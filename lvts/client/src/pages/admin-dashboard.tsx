import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Users, CheckCircle, Clock, XCircle, UserPlus, List, Filter, LogOut, UserCircle, Layers, Copy, Trash2, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertCandidateSchema } from "@shared/schema";

type CandidateForm = z.infer<typeof insertCandidateSchema>;

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters long"),
  confirmPassword: z.string().min(1, "Please confirm your new password"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type PasswordChangeForm = z.infer<typeof changePasswordSchema>;

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [generatedLink, setGeneratedLink] = useState<string>("");
  const [showGeneratedLink, setShowGeneratedLink] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);

  // Check auth on mount
  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      setLocation("/admin");
    }
  }, [setLocation]);

  const form = useForm<CandidateForm>({
    resolver: zodResolver(insertCandidateSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
    },
  });

  const passwordForm = useForm<PasswordChangeForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Get dashboard stats
  const { data: stats } = useQuery({
    queryKey: ["/api/admin/stats"],
    queryFn: async () => {
      const response = await fetch("/api/admin/stats", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to fetch stats");
      return response.json();
    },
  });

  // Get candidates list
  const { data: candidatesData } = useQuery({
    queryKey: ["/api/admin/candidates", currentPage, pageSize, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
        ...(statusFilter !== "all" && { status: statusFilter }),
      });
      
      const response = await fetch(`/api/admin/candidates?${params}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to fetch candidates");
      return response.json();
    },
  });

  // Extract candidates and pagination info from API response
  const candidates = candidatesData?.candidates || [];
  const pagination = candidatesData?.pagination || { page: 1, pageSize: 10, total: 0, totalPages: 0 };

  const addCandidateMutation = useMutation({
    mutationFn: async (data: CandidateForm) => {
      const response = await fetch("/api/admin/candidates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create candidate");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/candidates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      
      setGeneratedLink(data.testLink);
      setShowGeneratedLink(true);
      
      toast({
        title: "Test link generated!",
        description: "Candidate added successfully. Send the link to begin the test.",
      });
      
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create candidate",
        variant: "destructive",
      });
    },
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
      queryClient.invalidateQueries({ queryKey: ["/api/admin/candidates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      
      toast({
        title: "Candidate deleted",
        description: "Candidate and all test results have been permanently removed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete candidate",
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: PasswordChangeForm) => {
      const response = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to change password");
      }
      return response.json();
    },
    onSuccess: () => {
      setShowPasswordDialog(false);
      passwordForm.reset();
      toast({
        title: "Password changed",
        description: "Your password has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Password change failed",
        description: error.message || "Failed to change password",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    setLocation("/lvts/admin");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(generatedLink);
      toast({
        title: "Link copied!",
        description: "Test link copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Please copy the link manually",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCandidate = (candidateId: number, candidateName: string) => {
    if (window.confirm(`Are you sure you want to permanently delete ${candidateName} and all their test results? This action cannot be undone.`)) {
      deleteCandidateMutation.mutate(candidateId);
    }
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Completed</Badge>;
      case "in_progress":
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">In Progress</Badge>;
      case "expired":
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Expired</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Pending</Badge>;
    }
  };

  const onSubmit = (data: CandidateForm) => {
    addCandidateMutation.mutate(data);
  };

  const onPasswordSubmit = (data: PasswordChangeForm) => {
    changePasswordMutation.mutate(data);
  };

  const adminUser = JSON.parse(localStorage.getItem("adminUser") || "{}");

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 bg-neutral-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-neutral-500 mt-1">Manage candidates and monitor test results</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center text-sm text-neutral-500">
            <UserCircle className="mr-2" size={16} />
            <span>{adminUser.username || "Administrator"}</span>
          </div>
          <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" data-testid="button-change-password">
                <Key className="mr-2" size={16} />
                Change Password
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Change Password</DialogTitle>
                <DialogDescription>
                  Enter your current password and choose a new password.
                </DialogDescription>
              </DialogHeader>
              <Form {...passwordForm}>
                <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
                  <FormField
                    control={passwordForm.control}
                    name="currentPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="Enter your current password"
                            data-testid="input-current-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={passwordForm.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>New Password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="Enter your new password"
                            data-testid="input-new-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={passwordForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm New Password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="Confirm your new password"
                            data-testid="input-confirm-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex space-x-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowPasswordDialog(false)}
                      className="flex-1"
                      data-testid="button-cancel-password"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={changePasswordMutation.isPending}
                      className="flex-1"
                      data-testid="button-save-password"
                    >
                      {changePasswordMutation.isPending ? "Changing..." : "Change Password"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          <Button
            onClick={handleLogout}
            variant="destructive"
            size="sm"
          >
            <LogOut className="mr-2" size={16} />
            Logout
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="border-neutral-200">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100">
                <Users className="text-brand-blue" size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-neutral-500">Total Candidates</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalCandidates || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-neutral-200">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100">
                <CheckCircle className="text-brand-green" size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-neutral-500">Completed Tests</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.completedTests || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-neutral-200">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-yellow-100">
                <Clock className="text-yellow-600" size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-neutral-500">In Progress</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.inProgress || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-neutral-200">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-red-100">
                <XCircle className="text-red-500" size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-neutral-500">Incomplete</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.incomplete || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Add New Candidate Form */}
        <div className="lg:col-span-1">
          <Card className="border-neutral-200">
            <CardHeader>
              <CardTitle className="flex items-center text-lg">
                <UserPlus className="mr-2 text-brand-blue" size={20} />
                Add New Candidate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    placeholder="Enter first name"
                    className="border-neutral-200 focus:ring-brand-blue focus:border-brand-blue"
                    {...form.register("firstName")}
                  />
                  {form.formState.errors.firstName && (
                    <p className="text-red-500 text-sm mt-1">{form.formState.errors.firstName.message}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    placeholder="Enter last name" 
                    className="border-neutral-200 focus:ring-brand-blue focus:border-brand-blue"
                    {...form.register("lastName")}
                  />
                  {form.formState.errors.lastName && (
                    <p className="text-red-500 text-sm mt-1">{form.formState.errors.lastName.message}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter email address"
                    className="border-neutral-200 focus:ring-brand-blue focus:border-brand-blue"
                    {...form.register("email")}
                  />
                  {form.formState.errors.email && (
                    <p className="text-red-500 text-sm mt-1">{form.formState.errors.email.message}</p>
                  )}
                </div>
                
                <Button
                  type="submit"
                  className="w-full bg-brand-blue hover:bg-blue-700"
                  disabled={addCandidateMutation.isPending}
                >
                  <Layers className="mr-2" size={16} />
                  {addCandidateMutation.isPending ? "Creating..." : "Create Test Link"}
                </Button>
              </form>
              
              {/* Generated Link Display */}
              {showGeneratedLink && (
                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="text-sm font-medium text-green-800 mb-2">Test Link Generated!</h4>
                  <div className="flex items-center space-x-2">
                    <Input
                      readOnly
                      value={generatedLink}
                      className="flex-1 bg-white border-green-300 text-sm"
                    />
                    <Button
                      size="sm"
                      onClick={copyLink}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Copy size={16} />
                    </Button>
                  </div>
                  <p className="text-xs text-green-600 mt-2">Link expires in 24 hours. Send this to the candidate.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Candidates List */}
        <div className="lg:col-span-2">
          <Card className="border-neutral-200">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center text-lg">
                  <List className="mr-2 text-brand-blue" size={20} />
                  Recent Candidates
                </CardTitle>
                <div className="flex space-x-2">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                    data-testid="button-filter"
                  >
                    <Filter className="mr-1" size={16} />
                    Filter
                  </Button>
                </div>
              </div>
            </CardHeader>
            {showFilters && (
              <div className="px-6 pb-4 border-b border-neutral-200">
                <div className="flex space-x-4 items-center">
                  <Label htmlFor="status-filter" className="text-sm font-medium">
                    Status:
                  </Label>
                  <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                  {statusFilter !== "all" && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setStatusFilter("all")}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )}
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-neutral-50">
                      <TableHead>Candidate</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {candidates?.map((candidate: any) => (
                      <TableRow key={candidate.id} className="hover:bg-neutral-50">
                        <TableCell>
                          <div className="flex items-center">
                            <div className="h-10 w-10 rounded-full bg-brand-blue flex items-center justify-center text-white font-medium text-sm">
                              {candidate.firstName[0]}{candidate.lastName[0]}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {candidate.firstName} {candidate.lastName}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-neutral-500">{candidate.email}</TableCell>
                        <TableCell>{getStatusBadge(candidate.status)}</TableCell>
                        <TableCell className="text-sm text-neutral-500">
                          {new Date(candidate.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            {candidate.status === "completed" ? (
                              <Button
                                size="sm"
                                variant="link"
                                onClick={() => setLocation(`/lvts/admin/results/${candidate.id}`)}
                                className="text-brand-blue hover:text-blue-700 p-0"
                              >
                                View Results
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="link"
                                onClick={() => {
                                  const testLink = `${window.location.protocol}//${window.location.host}/lvts/test/${candidate.testToken}`;
                                  setGeneratedLink(testLink);
                                  setShowGeneratedLink(true);
                                }}
                                className="text-brand-blue hover:text-blue-700 p-0"
                              >
                                View Link
                              </Button>
                            )}
                            {candidate.status !== "completed" && candidate.status !== "expired" && (
                              <Button
                                size="sm"
                                variant="link"
                                onClick={async () => {
                                  try {
                                    const testLink = `${window.location.protocol}//${window.location.host}/lvts/test/${candidate.testToken}`;
                                    await navigator.clipboard.writeText(testLink);
                                    toast({
                                      title: "Link copied!",
                                      description: "Test link copied to clipboard",
                                    });
                                  } catch (error) {
                                    toast({
                                      title: "Copy failed",
                                      description: "Please copy the link manually",
                                      variant: "destructive",
                                    });
                                  }
                                }}
                                className="text-neutral-500 hover:text-gray-700 p-0"
                              >
                                Copy Link
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="link"
                              onClick={() => handleDeleteCandidate(candidate.id, `${candidate.firstName} ${candidate.lastName}`)}
                              className="text-red-500 hover:text-red-700 p-0"
                              disabled={deleteCandidateMutation.isPending}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {/* Pagination Controls */}
              {pagination.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-neutral-200">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-neutral-500">
                      Showing {((pagination.page - 1) * pagination.pageSize) + 1} to{" "}
                      {Math.min(pagination.page * pagination.pageSize, pagination.total)} of{" "}
                      {pagination.total} candidates
                    </div>
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious 
                            className={pagination.page <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                            onClick={() => pagination.page > 1 && handlePageChange(pagination.page - 1)}
                            data-testid="button-previous-page"
                          />
                        </PaginationItem>
                        
                        {/* Page numbers */}
                        {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                          const pageNumber = Math.max(1, Math.min(
                            pagination.totalPages - 4,
                            pagination.page - 2
                          )) + i;
                          
                          if (pageNumber <= pagination.totalPages) {
                            return (
                              <PaginationItem key={pageNumber}>
                                <PaginationLink
                                  isActive={pageNumber === pagination.page}
                                  onClick={() => handlePageChange(pageNumber)}
                                  className="cursor-pointer"
                                  data-testid={`button-page-${pageNumber}`}
                                >
                                  {pageNumber}
                                </PaginationLink>
                              </PaginationItem>
                            );
                          }
                          return null;
                        })}
                        
                        <PaginationItem>
                          <PaginationNext 
                            className={pagination.page >= pagination.totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                            onClick={() => pagination.page < pagination.totalPages && handlePageChange(pagination.page + 1)}
                            data-testid="button-next-page"
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
