import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Calendar, Clock, Download, Play, Pause, Trash2, FileBarChart2 } from 'lucide-react';
import { ReportSchedulePanel } from './ReportSchedulePanel';
import { DocumentStudioScreen } from './DocumentStudioScreen';
import { toast } from 'sonner';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';

interface ReportSchedule {
  id: string;
  name: string;
  frequency: string;
  screens: string[];
  format: string;
  recipients: string[];
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
}

const FREQ_LABELS: Record<string, string> = {
  daily: 'Quotidien',
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
};

export function ReportCenterScreen() {
  const [schedules, setSchedules] = useState<ReportSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('report_schedules')
        .select('*')
        .order('created_at', { ascending: false });
      if (data) setSchedules(data as unknown as ReportSchedule[]);
      setLoading(false);
    })();
  }, []);

  const activeCount = schedules.filter((s) => s.is_active).length;

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="report_center"
        moduleLabel="Centre de Rapports"
        moduleIcon={<FileBarChart2 className="h-5 w-5 text-primary" />}
        moduleSummary={`${schedules.length} rapports · ${activeCount} actifs`}
      />

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{schedules.length}</p>
              <p className="text-xs text-muted-foreground">Rapports planifiés</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <Play className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{activeCount}</p>
              <p className="text-xs text-muted-foreground">Actifs</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
              <Clock className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{schedules.length - activeCount}</p>
              <p className="text-xs text-muted-foreground">Inactifs</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="templates" className="space-y-4">
        <TabsList>
          <TabsTrigger value="templates">Templates & Génération</TabsTrigger>
          <TabsTrigger value="scheduled">Rapports Automatisés</TabsTrigger>
        </TabsList>

        <TabsContent value="templates">
          <DocumentStudioScreen />
        </TabsContent>

        <TabsContent value="scheduled">
          <ReportSchedulePanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
