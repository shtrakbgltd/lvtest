import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Timer } from "@/components/timer";
import { ProgressBar } from "@/components/progress-bar";
import { lsrpQuestions, surveyPages } from "@/lib/lsrp-questions";

export default function CandidateTest() {
  console.log(`[DEBUG] CandidateTest component mounting/re-rendering`);
  console.log(`[DEBUG] Environment:`, import.meta.env.MODE);
  console.log(`[DEBUG] Base URL:`, import.meta.env.BASE_URL);
  console.log(`[DEBUG] Document ready state:`, document.readyState);
  console.log(`[DEBUG] User Agent:`, navigator.userAgent);
  
  const [, params] = useRoute("/lvts/test/:token");
  console.log(`[DEBUG] Frontend useRoute params:`, params);
  console.log(`[DEBUG] Frontend extracted token:`, params?.token);
  console.log(`[DEBUG] Frontend current window location:`, window.location.href);
  console.log(`[DEBUG] Frontend pathname:`, window.location.pathname);
  console.log(`[DEBUG] Frontend search:`, window.location.search);
  console.log(`[DEBUG] Frontend hash:`, window.location.hash);
  
  const { toast } = useToast();
  const [currentPage, setCurrentPage] = useState(0);
  const [responses, setResponses] = useState<Record<string, number>>({});
  const [latencies, setLatencies] = useState<Record<string, number>>({});
  const [pageStartTime, setPageStartTime] = useState(Date.now());
  const [timeRemaining, setTimeRemaining] = useState(600); // 10 minutes
  const [testStarted, setTestStarted] = useState(false);

  // Start test session
  const { data: testSession, isLoading, error: queryError } = useQuery({
    queryKey: ["/api/test", params?.token, "start"],
    queryFn: async () => {
      console.log(`[DEBUG] Frontend making API call to: /api/test/${params?.token}/start`);
      console.log(`[DEBUG] Full API URL:`, `${window.location.origin}/api/test/${params?.token}/start`);
      
      try {
        const response = await fetch(`/api/test/${params?.token}/start`);
        console.log(`[DEBUG] Frontend API response:`, {
          status: response.status,
          statusText: response.statusText,
          headers: Object.fromEntries(response.headers.entries()),
          url: response.url,
          ok: response.ok
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.log(`[DEBUG] Frontend API error text:`, errorText);
          let error;
          try {
            error = JSON.parse(errorText);
          } catch (e) {
            error = { message: errorText || `HTTP ${response.status}` };
          }
          console.log(`[DEBUG] Frontend parsed API error:`, error);
          throw new Error(error.message || `Request failed with status ${response.status}`);
        }
        
        const data = await response.json();
        console.log(`[DEBUG] Frontend API success response:`, data);
        return data;
      } catch (fetchError) {
        console.error(`[DEBUG] Frontend fetch error:`, {
          error: fetchError,
          message: fetchError instanceof Error ? fetchError.message : String(fetchError),
          stack: fetchError instanceof Error ? fetchError.stack : undefined,
          token: params?.token,
          url: window.location.href
        });
        throw fetchError;
      }
    },
    enabled: !!params?.token,
  });

  console.log(`[DEBUG] Frontend useQuery state:`, {
    isLoading,
    queryError: queryError?.message,
    testSession,
    enabled: !!params?.token,
    token: params?.token
  });

  // Update session mutation
  const updateSessionMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch(`/api/test/${params?.token}/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update session");
      return response.json();
    },
  });

  // Complete test mutation
  const completeTestMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/test/${params?.token}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Failed to complete test");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Test completed",
        description: "Thank you for completing the self-assessment.",
      });
    },
  });

  // Global error handlers for debugging production issues
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error(`[DEBUG] Global JavaScript Error:`, {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error,
        stack: event.error?.stack,
        timestamp: new Date().toISOString(),
        url: window.location.href
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error(`[DEBUG] Unhandled Promise Rejection:`, {
        reason: event.reason,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        stack: event.reason?.stack
      });
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Initialize test data from session
  useEffect(() => {
    console.log(`[DEBUG] Initialize effect triggered, testSession:`, testSession);
    if (testSession?.session) {
      console.log(`[DEBUG] Initializing from session data:`, testSession.session);
      setCurrentPage(testSession.session.currentPage || 0);
      setResponses(testSession.session.responses || {});
      setLatencies(testSession.session.latencies || {});
      setTimeRemaining(testSession.session.timeRemaining || 600);
      setTestStarted(true);
      setPageStartTime(Date.now());
    } else {
      console.log(`[DEBUG] No session data to initialize from`);
    }
  }, [testSession]);

  // Save progress when responses change
  useEffect(() => {
    if (testStarted && Object.keys(responses).length > 0) {
      const debounceTimer = setTimeout(() => {
        updateSessionMutation.mutate({
          responses,
          latencies,
          currentPage,
          timeRemaining,
        });
      }, 1000);

      return () => clearTimeout(debounceTimer);
    }
  }, [responses, latencies, currentPage, timeRemaining, testStarted]);

  const handleResponse = (questionId: string, value: string) => {
    const responseTime = Date.now() - pageStartTime;
    setResponses(prev => ({ ...prev, [questionId]: parseInt(value) }));
    setLatencies(prev => ({ ...prev, [questionId]: responseTime }));
  };

  const handleNext = () => {
    const currentQuestions = surveyPages[currentPage];
    const missingResponses = currentQuestions.filter(qId => !responses[qId]);

    if (missingResponses.length > 0) {
      toast({
        title: "Incomplete responses",
        description: "Please answer all questions before proceeding.",
        variant: "destructive",
      });
      return;
    }

    if (currentPage < surveyPages.length - 1) {
      setCurrentPage(prev => prev + 1);
      setPageStartTime(Date.now());
    } else {
      // Complete test
      completeTestMutation.mutate();
    }
  };

  const handlePrevious = () => {
    if (currentPage > 0) {
      setCurrentPage(prev => prev - 1);
      setPageStartTime(Date.now());
    }
  };

  const handleTimeUp = () => {
    toast({
      title: "Time's up!",
      description: "The test time has expired and will be submitted automatically.",
      variant: "destructive",
    });
    completeTestMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue mx-auto mb-4"></div>
          <p className="text-neutral-500">Loading test...</p>
        </div>
      </div>
    );
  }

  if (completeTestMutation.isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <div className="mb-4">
              <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Test Completed</h1>
              <p className="text-neutral-500">
                Thank you for completing the self-assessment. Your responses have been recorded.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!testSession) {
    console.log(`[DEBUG] Frontend no testSession available. Query error:`, queryError);
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Test Not Available</h1>
            <p className="text-neutral-500">
              This test link is invalid or has expired. Please contact your administrator for a new link.
            </p>
            {queryError && (
              <div className="mt-4 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-600">
                Debug: {queryError.message}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestions = surveyPages[currentPage];
  const progress = ((currentPage + 1) / surveyPages.length) * 100;

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Header with Timer */}
      <div className="bg-white border-b border-neutral-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Self-Assessment Test</h1>
              <p className="text-sm text-neutral-500">Personal Assessment Questionnaire</p>
            </div>
            
            <Timer
              initialTime={timeRemaining}
              onTimeUp={handleTimeUp}
              onTimeUpdate={setTimeRemaining}
            />
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto py-8 px-6">
        {/* Progress Bar */}
        <ProgressBar
          current={currentPage + 1}
          total={surveyPages.length}
          percentage={progress}
        />

        {/* Instructions */}
        <Card className="bg-blue-50 border-blue-200 mb-8">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-blue-900 mb-2">Instructions</h2>
            <p className="text-blue-800">
              Please indicate how much you agree or disagree with the following statements. 
              Choose the response that best reflects your honest opinion.
            </p>
          </CardContent>
        </Card>

        {/* Questions Form */}
        <div className="space-y-8">
          {currentQuestions.map((questionId) => {
            const question = lsrpQuestions.find(q => q.id === questionId);
            if (!question) return null;

            return (
              <Card key={questionId} className="border-neutral-200">
                <CardContent className="pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-6">
                    {question.text}
                  </h3>
                  
                  <RadioGroup
                    value={responses[questionId]?.toString() || ""}
                    onValueChange={(value) => handleResponse(questionId, value)}
                  >
                    <div className="space-y-3">
                      {[
                        { value: "1", label: "Disagree strongly" },
                        { value: "2", label: "Disagree somewhat" },
                        { value: "3", label: "Agree somewhat" },
                        { value: "4", label: "Agree strongly" },
                      ].map((option) => (
                        <div key={option.value} className="flex items-center p-3 rounded-lg border border-neutral-200 hover:bg-neutral-50">
                          <RadioGroupItem
                            value={option.value}
                            id={`${questionId}-${option.value}`}
                            className="text-brand-blue"
                          />
                          <Label
                            htmlFor={`${questionId}-${option.value}`}
                            className="ml-3 text-gray-700 cursor-pointer flex-1"
                          >
                            {option.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>
            );
          })}

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handlePrevious}
              disabled={currentPage === 0}
            >
              Previous
            </Button>
            
            <div className="text-center">
              <p className="text-sm text-neutral-500 mb-2">
                Make sure all questions are answered before proceeding
              </p>
              <div className="flex space-x-2 justify-center">
                {Array.from({ length: surveyPages.length }, (_, i) => (
                  <div
                    key={i}
                    className={`w-3 h-3 rounded-full ${
                      i <= currentPage ? "bg-brand-blue" : "bg-neutral-300"
                    }`}
                  />
                ))}
              </div>
            </div>
            
            <Button
              onClick={handleNext}
              className="bg-brand-blue hover:bg-blue-700"
              disabled={completeTestMutation.isPending}
            >
              {currentPage === surveyPages.length - 1 ? "Finish" : "Next"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
