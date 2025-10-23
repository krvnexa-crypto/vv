import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Users, Clock, UserCheck, UserX, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Attendance {
  id: string;
  userId: string;
  userName?: string;
  date: string;
  checkIn: string;
  checkOut: string | null;
  totalHours: string | null;
  status: string;
}

export default function AdminAttendancePage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));

  // Get company attendance
  const { data: attendanceRecords, isLoading } = useQuery<Attendance[]>({
    queryKey: ['/api/attendance/company'],
    enabled: !!user,
  });

  // Debug logging
  console.log('Attendance Management Debug:', {
    attendanceRecordsCount: attendanceRecords?.length || 0,
    selectedDate,
    todayDate: new Date().toISOString().slice(0, 10),
    attendanceRecords: attendanceRecords?.map(a => ({
      id: a.id,
      userId: a.userId,
      date: a.date,
      checkIn: a.checkIn,
      checkOut: a.checkOut,
      status: a.status
    }))
  });

  // Filter by selected date - handle different date formats
  const filteredRecords = attendanceRecords?.filter(a => {
    const recordDate = new Date(a.date).toISOString().slice(0, 10);
    return recordDate === selectedDate;
  }) || [];

  // Get today's records - handle different date formats
  const todayRecords = attendanceRecords?.filter(a => {
    const recordDate = new Date(a.date).toISOString().slice(0, 10);
    const todayDate = new Date().toISOString().slice(0, 10);
    return recordDate === todayDate;
  }) || [];

  console.log('Filtered Records Debug:', {
    filteredRecordsCount: filteredRecords.length,
    todayRecordsCount: todayRecords.length,
    todayRecords: todayRecords.map(r => ({
      id: r.id,
      date: r.date,
      status: r.status,
      checkIn: r.checkIn,
      checkOut: r.checkOut
    }))
  });

  // Count present employees (those with checkIn and status present)
  const presentCount = todayRecords.filter(a => 
    a.status === 'present' && a.checkIn
  ).length;
  
  // Count active employees (present and not checked out)
  const activeCount = todayRecords.filter(a => 
    a.status === 'present' && a.checkIn && !a.checkOut
  ).length;

  console.log('Counts Debug:', {
    presentCount,
    activeCount,
    totalTodayRecords: todayRecords.length
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold" data-testid="text-admin-attendance-title">
          Attendance Management
        </h1>
        <p className="text-muted-foreground mt-1">Monitor employee attendance and work hours</p>
      </div>

      {/* Stats */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present Today</CardTitle>
            <UserCheck className="h-4 w-4 text-ring" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-present-today">
              {presentCount || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {todayRecords.length > 0 ? `${todayRecords.length} total records today` : 'No records today'}
            </p>
          </CardContent>
        </Card>
        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Currently Active</CardTitle>
            <Clock className="h-4 w-4 text-ring" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-active-now">
              {activeCount || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {activeCount > 0 ? 'Currently working' : 'No active employees'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Attendance Records */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle>Attendance Records</CardTitle>
              <CardDescription>View employee attendance by date</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 border rounded-md text-sm"
                data-testid="input-date-filter"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading attendance...</div>
          ) : filteredRecords.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
                  <TableHead>Total Hours</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((record) => (
                  <TableRow key={record.id} data-testid={`attendance-row-${record.id}`}>
                    <TableCell className="font-medium">{record.userName || 'Employee'}</TableCell>
                    <TableCell>{format(parseISO(record.date), 'MMM dd, yyyy')}</TableCell>
                    <TableCell>{format(parseISO(record.checkIn), 'hh:mm a')}</TableCell>
                    <TableCell>
                      {record.checkOut ? format(parseISO(record.checkOut), 'hh:mm a') : '-'}
                    </TableCell>
                    <TableCell>{record.totalHours || '-'}</TableCell>
                    <TableCell>
                      <Badge variant={record.status === 'present' ? 'default' : 'secondary'}>
                        {record.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No attendance records for {format(parseISO(selectedDate), 'MMMM dd, yyyy')}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
