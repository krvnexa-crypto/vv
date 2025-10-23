import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Clock, LogIn, LogOut, Coffee, Play, Pause, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Attendance {
  id: string;
  userId: string;
  date: string;
  checkIn: string;
  checkOut: string | null;
  location: string | null;
  totalHours: string | null;
  overtimeHours: string | null;
  status: string;
}

interface Break {
  id: string;
  attendanceId: string;
  breakStart: string;
  breakEnd: string | null;
  breakType: string;
}

export default function AttendancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  // Get today's attendance
  const { data: todayAttendance, isLoading: loadingToday } = useQuery<Attendance & { breaks?: Break[] }>({
    queryKey: ['/api/attendance/today', user?.id],
    enabled: !!user,
  });

  // Get attendance history
  const { data: attendanceHistory, isLoading: loadingHistory } = useQuery<Attendance[]>({
    queryKey: ['/api/attendance/history', user?.id, selectedMonth],
    enabled: !!user,
  });

  // Check-in mutation
  const checkInMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/attendance/check-in', {
        location: 'Office', // Could be enhanced with geolocation
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/today'] });
      toast({ title: 'Checked in successfully', description: 'Your attendance has been recorded' });
    },
    onError: (error: any) => {
      toast({ title: 'Check-in failed', description: error.message, variant: 'destructive' });
    },
  });

  // Check-out mutation
  const checkOutMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/attendance/check-out');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/today'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/history'] });
      toast({ title: 'Checked out successfully', description: 'Have a great day!' });
    },
    onError: (error: any) => {
      toast({ title: 'Check-out failed', description: error.message, variant: 'destructive' });
    },
  });

  // Break start mutation
  const breakStartMutation = useMutation({
    mutationFn: async () => {
      if (!todayAttendance?.id) throw new Error('No active check-in found');
      return await apiRequest('POST', '/api/attendance/break-start', {
        attendanceId: todayAttendance.id,
        breakType: 'regular',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/today'] });
      toast({ title: 'Break started', description: 'Enjoy your break!' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to start break', description: error.message, variant: 'destructive' });
    },
  });

  // Break end mutation
  const breakEndMutation = useMutation({
    mutationFn: async (breakId: string) => {
      return await apiRequest('PUT', `/api/attendance/break-end/${breakId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/today'] });
      toast({ title: 'Break ended', description: 'Welcome back!' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to end break', description: error.message, variant: 'destructive' });
    },
  });

  const activeBreak = todayAttendance?.breaks?.find(b => !b.breakEnd);
  const isCheckedIn = todayAttendance && !todayAttendance.checkOut;
  const isOnBreak = !!activeBreak;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold" data-testid="text-attendance-title">Attendance Tracker</h1>
        <p className="text-muted-foreground mt-1">Manage your check-ins and view attendance history</p>
      </div>

      {/* Today's Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-ring" />
            Today's Status - {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingToday ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Check-in Time</p>
                  <p className="text-xl font-semibold" data-testid="text-checkin-time">
                    {todayAttendance?.checkIn ? format(parseISO(todayAttendance.checkIn), 'hh:mm a') : 'Not checked in'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Check-out Time</p>
                  <p className="text-xl font-semibold" data-testid="text-checkout-time">
                    {todayAttendance?.checkOut ? format(parseISO(todayAttendance.checkOut), 'hh:mm a') : 'Not checked out'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Hours</p>
                  <p className="text-xl font-semibold" data-testid="text-total-hours">
                    {todayAttendance?.totalHours ? `${todayAttendance.totalHours} hrs` : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Status</p>
                  <Badge variant={isCheckedIn ? 'default' : 'secondary'} data-testid="badge-attendance-status">
                    {isCheckedIn ? (isOnBreak ? 'On Break' : 'Active') : 'Not Started'}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {!isCheckedIn && !todayAttendance && (
                  <Button 
                    onClick={() => checkInMutation.mutate()}
                    disabled={checkInMutation.isPending}
                    data-testid="button-check-in"
                  >
                    <LogIn className="mr-2 h-4 w-4" />
                    {checkInMutation.isPending ? 'Checking in...' : 'Check In'}
                  </Button>
                )}
                
                {isCheckedIn && (
                  <>
                    <Button 
                      onClick={() => checkOutMutation.mutate()}
                      disabled={checkOutMutation.isPending || isOnBreak}
                      variant="destructive"
                      data-testid="button-check-out"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      {checkOutMutation.isPending ? 'Checking out...' : 'Check Out'}
                    </Button>

                    {!isOnBreak ? (
                      <Button 
                        onClick={() => breakStartMutation.mutate()}
                        disabled={breakStartMutation.isPending}
                        variant="outline"
                        data-testid="button-break-start"
                      >
                        <Coffee className="mr-2 h-4 w-4" />
                        {breakStartMutation.isPending ? 'Starting...' : 'Start Break'}
                      </Button>
                    ) : (
                      <Button 
                        onClick={() => activeBreak && breakEndMutation.mutate(activeBreak.id)}
                        disabled={breakEndMutation.isPending}
                        variant="outline"
                        data-testid="button-break-end"
                      >
                        <Play className="mr-2 h-4 w-4" />
                        {breakEndMutation.isPending ? 'Ending...' : 'End Break'}
                      </Button>
                    )}
                  </>
                )}
              </div>

              {/* Break History Today */}
              {todayAttendance?.breaks && todayAttendance.breaks.length > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-sm font-medium mb-2">Today's Breaks</p>
                  <div className="space-y-2">
                    {todayAttendance.breaks.map((breakItem, index) => (
                      <div key={breakItem.id} className="flex items-center gap-4 text-sm" data-testid={`break-item-${index}`}>
                        <Pause className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {format(parseISO(breakItem.breakStart), 'hh:mm a')} - {' '}
                          {breakItem.breakEnd ? format(parseISO(breakItem.breakEnd), 'hh:mm a') : 'Ongoing'}
                        </span>
                        <Badge variant="outline">{breakItem.breakType}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Attendance History */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle>Attendance History</CardTitle>
              <CardDescription>Your attendance records</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-1.5 border rounded-md text-sm"
                data-testid="input-month-filter"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loadingHistory ? (
            <div className="text-center py-8 text-muted-foreground">Loading history...</div>
          ) : attendanceHistory && attendanceHistory.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
                  <TableHead>Total Hours</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendanceHistory.map((record) => (
                  <TableRow key={record.id} data-testid={`attendance-row-${record.id}`}>
                    <TableCell className="font-medium">
                      {format(parseISO(record.date), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>{format(parseISO(record.checkIn), 'hh:mm a')}</TableCell>
                    <TableCell>
                      {record.checkOut ? format(parseISO(record.checkOut), 'hh:mm a') : '-'}
                    </TableCell>
                    <TableCell>{record.totalHours || '-'}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={record.status === 'present' ? 'default' : 'secondary'}
                      >
                        {record.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No attendance records for this month
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
