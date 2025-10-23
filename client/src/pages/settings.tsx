import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Settings as SettingsIcon, Building } from 'lucide-react';

interface CompanySettings {
  id: string;
  companyId: string;
  workingHoursPerDay: string;
  workingDaysPerWeek: number;
  weekendDays: string[];
  overtimeRate: string;
  currency: string;
  timezone: string;
  dateFormat: string;
  fiscalYearStart: string;
  enableBiometricAuth: boolean;
  enableGeofencing: boolean;
}

interface Company {
  id: string;
  name: string;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Get company settings
  const { data: settings, isLoading } = useQuery<CompanySettings>({
    queryKey: ['/api/settings/company'],
    enabled: !!user,
  });

  // Get company info
  const { data: company } = useQuery<Company>({
    queryKey: ['/api/settings/company-info'],
    enabled: !!user,
  });

  // Form state
  const [workingHours, setWorkingHours] = useState('');
  const [workingDays, setWorkingDays] = useState('');
  const [overtimeRate, setOvertimeRate] = useState('');
  const [currency, setCurrency] = useState('');
  const [timezone, setTimezone] = useState('');
  const [companyName, setCompanyName] = useState('');

  // Initialize form when settings load
  useState(() => {
    if (settings) {
      setWorkingHours(settings.workingHoursPerDay);
      setWorkingDays(settings.workingDaysPerWeek.toString());
      setOvertimeRate(settings.overtimeRate);
      setCurrency(settings.currency);
      setTimezone(settings.timezone);
    }
    if (company) {
      setCompanyName(company.name);
    }
  });

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('PUT', '/api/settings/company', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
      toast({ title: 'Settings updated', description: 'Company settings have been saved' });
    },
    onError: (error: any) => {
      toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
    },
  });

  // Update company info mutation
  const updateCompanyMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      return await apiRequest('PUT', '/api/settings/company-info', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings/company-info'] });
      toast({ title: 'Company name updated', description: 'Changes have been saved' });
    },
    onError: (error: any) => {
      toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
    },
  });

  const handleSaveSettings = () => {
    updateSettingsMutation.mutate({
      workingHoursPerDay: workingHours,
      workingDaysPerWeek: parseInt(workingDays),
      overtimeRate,
      currency,
      timezone,
    });
  };

  const handleSaveCompany = () => {
    if (!companyName.trim()) {
      toast({ title: 'Validation error', description: 'Company name is required', variant: 'destructive' });
      return;
    }
    updateCompanyMutation.mutate({ name: companyName });
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'hr';

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-96">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">Settings are only accessible to administrators</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold" data-testid="text-settings-title">
          Settings
        </h1>
        <p className="text-muted-foreground mt-1">Manage company and system settings</p>
      </div>

      <Tabs defaultValue="company" className="w-full">
        <TabsList>
          <TabsTrigger value="company" data-testid="tab-company">Company</TabsTrigger>
          <TabsTrigger value="work" data-testid="tab-work">Work Hours</TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building className="h-5 w-5 text-ring" />
                <CardTitle>Company Information</CardTitle>
              </div>
              <CardDescription>Update your company details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">Company Name</Label>
                <Input
                  id="company-name"
                  value={companyName || company?.name || ''}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Your Company Name"
                  data-testid="input-company-name"
                />
              </div>
              <Button 
                onClick={handleSaveCompany}
                disabled={updateCompanyMutation.isPending}
                data-testid="button-save-company"
              >
                {updateCompanyMutation.isPending ? 'Saving...' : 'Save Company Info'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="work" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <SettingsIcon className="h-5 w-5 text-ring" />
                <CardTitle>Work Hours Configuration</CardTitle>
              </div>
              <CardDescription>Configure work hours and overtime settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading settings...</div>
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="working-hours">Working Hours Per Day</Label>
                      <Input
                        id="working-hours"
                        type="number"
                        value={workingHours || settings?.workingHoursPerDay || ''}
                        onChange={(e) => setWorkingHours(e.target.value)}
                        placeholder="8"
                        data-testid="input-working-hours"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="working-days">Working Days Per Week</Label>
                      <Input
                        id="working-days"
                        type="number"
                        value={workingDays || settings?.workingDaysPerWeek.toString() || ''}
                        onChange={(e) => setWorkingDays(e.target.value)}
                        placeholder="5"
                        data-testid="input-working-days"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="overtime-rate">Overtime Rate (multiplier)</Label>
                      <Input
                        id="overtime-rate"
                        type="number"
                        step="0.1"
                        value={overtimeRate || settings?.overtimeRate || ''}
                        onChange={(e) => setOvertimeRate(e.target.value)}
                        placeholder="1.5"
                        data-testid="input-overtime-rate"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="currency">Currency</Label>
                      <Select value={currency || settings?.currency} onValueChange={setCurrency}>
                        <SelectTrigger id="currency" data-testid="select-currency">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="INR">INR (₹)</SelectItem>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timezone">Timezone</Label>
                      <Select value={timezone || settings?.timezone} onValueChange={setTimezone}>
                        <SelectTrigger id="timezone" data-testid="select-timezone">
                          <SelectValue placeholder="Select timezone" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Asia/Kolkata">Asia/Kolkata (IST)</SelectItem>
                          <SelectItem value="America/New_York">America/New York (EST)</SelectItem>
                          <SelectItem value="Europe/London">Europe/London (GMT)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button 
                    onClick={handleSaveSettings}
                    disabled={updateSettingsMutation.isPending}
                    data-testid="button-save-settings"
                  >
                    {updateSettingsMutation.isPending ? 'Saving...' : 'Save Settings'}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
