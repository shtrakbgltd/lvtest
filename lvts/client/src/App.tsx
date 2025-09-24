import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AdminLogin from "@/pages/admin-login";
import AdminDashboard from "@/pages/admin-dashboard";
import CandidateTest from "@/pages/candidate-test";
import TestResults from "@/pages/test-results";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/lvts" component={AdminLogin} />
      <Route path="/lvts/" component={AdminLogin} />
      <Route path="/lvts/admin" component={AdminLogin} />
      <Route path="/lvts/admin/dashboard" component={AdminDashboard} />
      <Route path="/lvts/admin/results/:candidateId" component={TestResults} />
      <Route path="/lvts/test/:token" component={CandidateTest} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [location] = useLocation();
  console.log(`[DEBUG] App current location:`, location);
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;