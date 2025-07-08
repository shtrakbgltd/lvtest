import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FileText, Download, Printer, BarChart3, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";

export default function TestResults() {
  const [, params] = useRoute("/admin/results/:candidateId");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: results, isLoading } = useQuery({
    queryKey: ["/api/admin/candidates", params?.candidateId, "results"],
    queryFn: async () => {
      const response = await fetch(`/api/admin/candidates/${params?.candidateId}/results`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to fetch results");
      return response.json();
    },
    enabled: !!params?.candidateId,
  });

  const deleteCandidateMutation = useMutation({
    mutationFn: async (candidateId: number) => {
      const response = await fetch(`/api/admin/candidates/${candidateId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to delete candidate");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Candidate deleted",
        description: "Candidate and all test results have been permanently removed.",
      });
      setLocation("/admin/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete candidate",
        variant: "destructive",
      });
    },
  });

  const handleDeleteCandidate = () => {
    if (!results) return;
    
    const candidateName = `${results.candidate.firstName} ${results.candidate.lastName}`;
    if (window.confirm(`Are you sure you want to permanently delete ${candidateName} and all their test results? This action cannot be undone.`)) {
      deleteCandidateMutation.mutate(results.candidate.id);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue mx-auto mb-4"></div>
          <p className="text-neutral-500">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <FileText className="h-16 w-16 text-neutral-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Results Not Found</h1>
            <p className="text-neutral-500">
              The test results for this candidate are not available.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { candidate, testSession } = results;
  const totalQuestions = 26;
  const primaryMaxScore = 64;
  const secondaryMaxScore = 40;
  const totalMaxScore = 104;

  const primaryPercentage = (testSession.primaryPsychopathyScore / primaryMaxScore) * 100;
  const secondaryPercentage = (testSession.secondaryPsychopathyScore / secondaryMaxScore) * 100;
  const totalPercentage = (testSession.totalScore / totalMaxScore) * 100;

  const formatDuration = (startTime: string, endTime: string) => {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diff = Math.floor((end.getTime() - start.getTime()) / 1000);
    const minutes = Math.floor(diff / 60);
    const seconds = diff % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 bg-neutral-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Test Results</h1>
          <p className="text-neutral-500 mt-1">Detailed analysis and scoring</p>
        </div>
        <div className="flex space-x-3">
          <Button
            onClick={handleDeleteCandidate}
            variant="destructive"
            disabled={deleteCandidateMutation.isPending}
          >
            <Trash2 className="mr-2" size={16} />
            {deleteCandidateMutation.isPending ? "Deleting..." : "Delete Candidate"}
          </Button>
          <Button
            onClick={() => setLocation("/admin/dashboard")}
            className="bg-brand-blue hover:bg-blue-700"
          >
            <ArrowLeft className="mr-2" size={16} />
            Back to Dashboard
          </Button>
        </div>
      </div>

      {/* Candidate Info */}
      <Card className="border-neutral-200 mb-8">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="h-16 w-16 rounded-full bg-brand-blue flex items-center justify-center text-white font-bold text-xl">
                {candidate.firstName[0]}{candidate.lastName[0]}
              </div>
              <div className="ml-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  {candidate.firstName} {candidate.lastName}
                </h2>
                <p className="text-neutral-500">{candidate.email}</p>
                <div className="flex items-center mt-2 space-x-4">
                  <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                    Completed
                  </Badge>
                  <span className="text-sm text-neutral-500">
                    Completed on {new Date(testSession.completedAt).toLocaleDateString()} at{" "}
                    {new Date(testSession.completedAt).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-sm text-neutral-500">Test Duration</div>
              <div className="text-2xl font-bold text-gray-900">
                {formatDuration(testSession.startedAt, testSession.completedAt)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Score Summary */}
        <div className="lg:col-span-1 space-y-6">
          {/* Total Score */}
          <Card className="border-neutral-200">
            <CardHeader>
              <CardTitle>Overall Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <div className="text-4xl font-bold text-brand-blue mb-2">
                  {testSession.totalScore}
                </div>
                <div className="text-sm text-neutral-500 mb-4">out of {totalMaxScore}</div>
                <Progress value={totalPercentage} className="h-3" />
              </div>
            </CardContent>
          </Card>

          {/* Primary Score */}
          <Card className="border-neutral-200">
            <CardHeader>
              <CardTitle>Primary Scale (PS)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl font-bold text-gray-900">
                  {testSession.primaryPsychopathyScore}
                </span>
                <span className="text-sm text-neutral-500">out of {primaryMaxScore}</span>
              </div>
              <Progress value={primaryPercentage} className="h-2 mb-2" />
              <p className="text-xs text-neutral-500">Measures interpersonal traits</p>
            </CardContent>
          </Card>

          {/* Secondary Score */}
          <Card className="border-neutral-200">
            <CardHeader>
              <CardTitle>Secondary Scale (SS)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl font-bold text-gray-900">
                  {testSession.secondaryPsychopathyScore}
                </span>
                <span className="text-sm text-neutral-500">out of {secondaryMaxScore}</span>
              </div>
              <Progress value={secondaryPercentage} className="h-2 mb-2" />
              <p className="text-xs text-neutral-500">Measures behavioral traits</p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analysis */}
        <div className="lg:col-span-2">
          <Card className="border-neutral-200">
            <CardHeader>
              <CardTitle>Response Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Response Time Chart Placeholder */}
              <div className="mb-8">
                <h4 className="text-md font-medium text-gray-900 mb-4">Response Times by Question</h4>
                <div className="h-64 bg-neutral-50 rounded-lg flex items-center justify-center">
                  <div className="text-center text-neutral-500">
                    <BarChart3 className="mx-auto mb-2" size={48} />
                    <p>Response time visualization would be implemented here</p>
                    <p className="text-sm">
                      Average response time:{" "}
                      {Object.values(testSession.latencies as Record<string, number>).length > 0
                        ? (
                            Object.values(testSession.latencies as Record<string, number>).reduce(
                              (sum, time) => sum + time,
                              0
                            ) /
                            Object.values(testSession.latencies as Record<string, number>).length /
                            1000
                          ).toFixed(1)
                        : "0"}{" "}
                      seconds
                    </p>
                  </div>
                </div>
              </div>

              {/* Question Breakdown */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-4">Question Responses</h4>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-neutral-50">
                        <TableHead>Question</TableHead>
                        <TableHead>Response</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Time (s)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(testSession.responses as Record<string, number>).map(
                        ([questionId, response]) => {
                          const responseLabels = {
                            1: "Disagree strongly",
                            2: "Disagree somewhat", 
                            3: "Agree somewhat",
                            4: "Agree strongly",
                          };
                          
                          const latency = (testSession.latencies as Record<string, number>)[questionId];
                          
                          return (
                            <TableRow key={questionId}>
                              <TableCell>{questionId}</TableCell>
                              <TableCell>
                                {responseLabels[response as keyof typeof responseLabels]}
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary">{response}</Badge>
                              </TableCell>
                              <TableCell className="text-neutral-500">
                                {latency ? (latency / 1000).toFixed(1) : "N/A"}
                              </TableCell>
                            </TableRow>
                          );
                        }
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Export Options */}
              <div className="mt-8 pt-6 border-t border-neutral-200">
                <div className="flex space-x-4">
                  <Button variant="outline">
                    <FileText className="mr-2" size={16} />
                    Export PDF
                  </Button>
                  <Button variant="outline">
                    <Download className="mr-2" size={16} />
                    Export CSV
                  </Button>
                  <Button variant="outline">
                    <Printer className="mr-2" size={16} />
                    Print
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
