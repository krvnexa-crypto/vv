import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Calendar, Clock, DollarSign, FileText, MapPin, User, Briefcase } from 'lucide-react';
import { format } from 'date-fns';
import type { Leave, Attendance, Salary, TravelRequest } from '@shared/schema';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activityLog, setActivityLog] = useState('');
  const currentDate = new Date();

  // Fetch today's attendance with real-time updates
  const { data: todayAttendance } = useQuery<Attendance>({
    queryKey: [`/api/attendance/today/${user?.id}`],
    enabled: !!user,
    refetchOnWindowFocus: true,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch all attendance for this month with real-time updates
  const { data: allAttendance = [] } = useQuery<Attendance[]>({
    queryKey: [`/api/attendance/user/${user?.id}`],
    enabled: !!user,
    refetchOnWindowFocus: true,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch recent leaves with real-time updates
  const { data: recentLeaves = [] } = useQuery<Leave[]>({
    queryKey: [`/api/leaves/user/${user?.id}`],
    enabled: !!user,
    refetchOnWindowFocus: true,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch recent salary
  const currentMonth = format(currentDate, 'yyyy-MM');
  const { data: currentSalary } = useQuery<Salary>({
    queryKey: [`/api/salaries/user/${user?.id}/month/${currentMonth}`],
    enabled: !!user,
  });

  // Fetch travel claims with real-time updates
  const { data: travelClaims = [] } = useQuery<TravelRequest[]>({
    queryKey: [`/api/travel/history/${user?.id}`],
    enabled: !!user,
    refetchOnWindowFocus: true,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Calculate stats
  const attendanceStatus = todayAttendance?.checkIn ? 'Present' : 'Absent';
  const thisMonthAttendance = allAttendance.filter(a => {
    const attDate = new Date(a.date);
    return attDate.getMonth() === currentDate.getMonth() && 
           attDate.getFullYear() === currentDate.getFullYear();
  }).length;

  const pendingLeaves = recentLeaves.filter(l => l.status === 'pending').length;
  const pendingTravel = travelClaims.filter(t => t.status === 'pending').length;
  
  // Get recent leaves for display (limit to 2)
  const displayLeaves = recentLeaves.slice(0, 2);

  const saveActivityMutation = useMutation({
    mutationFn: async () => {
      if (!activityLog.trim()) {
        throw new Error('Please enter some activity details');
      }
      return await apiRequest('POST', '/api/activity-logs', {
        userId: user?.id,
        date: format(new Date(), 'yyyy-MM-dd'),
        activities: activityLog,
      });
    },
    onSuccess: () => {
      toast({
        title: 'Activity Saved',
        description: 'Your daily activity log has been saved successfully.',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/activity-logs/user/${user?.id}`] });
      setActivityLog('');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-employee-welcome">
            Welcome back, {user?.fullName || 'Employee'}
          </h1>
          <p className="text-muted-foreground mt-1" data-testid="text-employee-role">
            {user?.position || 'Employee'} • {user?.department || 'Department'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span data-testid="text-current-date">{format(currentDate, 'EEEE, MMMM d, yyyy')}</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Attendance</CardTitle>
            <Calendar className="h-4 w-4 text-ring" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-attendance-status">{attendanceStatus}</div>
            <p className="text-xs text-muted-foreground mt-1">{thisMonthAttendance} Days this month</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Salary</CardTitle>
            <DollarSign className="h-4 w-4 text-ring" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-salary-amount">
              {currentSalary ? `₹${currentSalary.basicSalary.toLocaleString()}` : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {currentSalary ? format(new Date(currentSalary.month), 'MMMM yyyy') : 'No salary data'}
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leave Balance</CardTitle>
            <Briefcase className="h-4 w-4 text-ring" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-leave-balance">{recentLeaves.length}</div>
            <p className="text-xs text-muted-foreground mt-1">{pendingLeaves} pending approvals</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Travel Claims</CardTitle>
            <MapPin className="h-4 w-4 text-ring" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-travel-claims">{travelClaims.length}</div>
            <p className="text-xs text-muted-foreground mt-1">{pendingTravel} pending approval</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Activity Log */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-ring" />
              Daily Activity Log
            </CardTitle>
            <CardDescription>Record your activities for today</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="What did you work on today?"
              value={activityLog}
              onChange={(e) => setActivityLog(e.target.value)}
              className="min-h-32"
              data-testid="input-activity-log"
            />
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {format(currentDate, 'MMMM d, yyyy')}
              </p>
              <Button 
                size="sm" 
                onClick={() => saveActivityMutation.mutate()}
                disabled={saveActivityMutation.isPending || !activityLog.trim()}
                data-testid="button-save-activity"
              >
                {saveActivityMutation.isPending ? 'Saving...' : 'Save Log'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Manage your attendance and requests</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full justify-start" 
              variant="outline" 
              size="lg" 
              onClick={() => setLocation('/attendance')}
              data-testid="button-check-in"
            >
              <Clock className="mr-2 h-5 w-5" />
              Check In / Check Out
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline" 
              size="lg"
              onClick={() => setLocation('/leaves')}
              data-testid="button-apply-leave"
            >
              <Calendar className="mr-2 h-5 w-5" />
              Apply for Leave
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline" 
              size="lg"
              onClick={() => setLocation('/travel')}
              data-testid="button-add-travel"
            >
              <MapPin className="mr-2 h-5 w-5" />
              Add Travel Bill
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline" 
              size="lg"
              onClick={() => setLocation('/salary')}
              data-testid="button-view-payslip"
            >
              <DollarSign className="mr-2 h-5 w-5" />
              View Payslip
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline" 
              size="lg"
              onClick={() => setLocation('/profile')}
              data-testid="button-update-profile"
            >
              <User className="mr-2 h-5 w-5" />
              Update Profile
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Leaves */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Leave Applications</CardTitle>
          <CardDescription>Your leave history and status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {displayLeaves.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No leave applications yet</p>
            ) : (
              displayLeaves.map((leave, index) => (
                <div 
                  key={leave.id} 
                  className={`flex items-center justify-between border-l-4 pl-4 py-2 ${
                    leave.status === 'approved' ? 'border-l-chart-3' : 'border-l-chart-4'
                  }`}
                  data-testid={`leave-item-${index + 1}`}
                >
                  <div>
                    <p className="font-medium">{leave.leaveType}</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(leave.startDate), 'MMM dd')} - {format(new Date(leave.endDate), 'MMM dd, yyyy')}
                    </p>
                  </div>
                  <Badge 
                    variant="default" 
                    className={leave.status === 'approved' ? 'bg-chart-3 hover:bg-chart-3' : 'bg-chart-4 hover:bg-chart-4'}
                  >
                    {leave.status ? leave.status.charAt(0).toUpperCase() + leave.status.slice(1) : 'Unknown'}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
