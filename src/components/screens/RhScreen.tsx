import { useState, useMemo } from 'react';
import { ExportButtons } from '@/components/layout/ExportButtons';
import { useKpiData } from '@/hooks/useKpiData';
import { ModuleInsightPanel } from '@/components/layout/ModuleInsightPanel';
import { DraggableModuleGrid } from '@/components/kpi/DraggableModuleGrid';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RhEffectifsTab } from './tabs/RhEffectifsTab';
import { RhPerformanceTab } from './tabs/RhPerformanceTab';
import { RhFormationTab } from './tabs/RhFormationTab';
import { RhCoutsTab } from './tabs/RhCoutsTab';
import { RhAnnuaireTab } from './tabs/RhAnnuaireTab';
import { RhOrganigrammeTab } from './tabs/RhOrganigrammeTab';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Wifi, WifiOff, Trash2, UserPlus, Users, PanelRight, PanelRightClose } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';

import { SEED_EMPLOYEES } from '@/data/seed-employees';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export function RhScreen() {
  const { data } = useKpiData({ screen: 'rh' });
  const queryClient = useQueryClient();
  const [syncResult, setSyncResult] = useState<{ message: string; details?: Record<string, number> } | null>(null);
  const [showInsight, setShowInsight] = useState(false);

  // Employee stats for score
  const { data: empStats } = useQuery({
    queryKey: ['rh-score-stats'],
    queryFn: async () => {
      const [empRes, statsRes] = await Promise.all([
        supabase.from('employees').select('direction, status').eq('status', 'actif'),
        supabase.from('employee_stats').select('direction, presence_rate, training_rate').order('year', { ascending: false }).limit(50),
      ]);
      const employees = empRes.data ?? [];
      const directions = [...new Set(employees.map(e => e.direction))];
      const avgPresence = statsRes.data && statsRes.data.length > 0
        ? statsRes.data.reduce((s, r) => s + (r.presence_rate ?? 0), 0) / statsRes.data.length : 92;
      const avgTraining = statsRes.data && statsRes.data.length > 0
        ? statsRes.data.reduce((s, r) => s + (r.training_rate ?? 0), 0) / statsRes.data.length : 45;
      return { total: employees.length, directions: directions.length, avgPresence, avgTraining, directionList: directions };
    },
  });

  const score = useMemo(() => {
    const presence = empStats?.avgPresence ?? 90;
    const training = empStats?.avgTraining ?? 40;
    return Math.round((presence * 0.6 + training * 0.4));
  }, [empStats]);

  const { data: healthStatus } = useQuery({
    queryKey: ['d365_health'],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'health' } });
        if (error) return { status: 'offline' };
        return data;
      } catch { return { status: 'offline' }; }
    },
    refetchInterval: 60000,
  });
  const isOnline = healthStatus?.status === 'online';

  const syncHrMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'sync-hr' } });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      const result = data?.result;
      toast.success(result?.message || 'Synchronisation RH terminée');
      setSyncResult({ message: result?.message, details: result?.details });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (e) => toast.error(`Erreur sync RH: ${e.message}`),
  });

  const importPersonnelMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('import-personnel', { body: { employes: SEED_EMPLOYEES } });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      toast.success(data?.result?.message || 'Import terminé');
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (e) => toast.error(`Erreur import: ${e.message}`),
  });

  const { data: inactiveCount = 0 } = useQuery({
    queryKey: ['employees-inactive-count'],
    queryFn: async () => {
      const { count } = await supabase.from('employees').select('*', { count: 'exact', head: true }).eq('status', 'inactif');
      return count ?? 0;
    },
  });

  const purgeMutation = useMutation({
    mutationFn: async () => {
      const { data } = await supabase.from('employees').delete().eq('status', 'inactif').select('id');
      return data?.length ?? 0;
    },
    onSuccess: (count) => {
      toast.success(`${count} employé(s) inactif(s) supprimé(s)`);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });

  const aiContext = `${empStats?.total ?? 0} employés actifs, ${empStats?.directions ?? 0} directions, taux présence moyen: ${Math.round(empStats?.avgPresence ?? 0)}%, taux formation: ${Math.round(empStats?.avgTraining ?? 0)}%`;

  return (
    <div className="space-y-4">
      <ModuleCockpitHeader moduleId="rh" moduleLabel="Ressources Humaines" moduleDescription="Effectifs, performance, formation et organigramme de l'ANSUT." moduleIcon={<Users className="h-5 w-5 text-primary" />} moduleSummary="Effectifs · Performance · Formation · Organigramme" gradient="var(--gradient-rh)" score={score}>
        <div className="flex items-center gap-2 flex-wrap">
          {data && <ExportButtons data={data} screenLabel="Ressources Humaines" />}
          <Badge variant={isOnline ? 'default' : 'destructive'} className="text-xs gap-1">
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? 'D365' : 'Hors ligne'}
          </Badge>
          <Button size="sm" variant="outline" onClick={() => syncHrMutation.mutate()} disabled={syncHrMutation.isPending || !isOnline} className="gap-2">
            <RefreshCw className={cn('h-4 w-4', syncHrMutation.isPending && 'animate-spin')} />
            Sync D365
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => setShowInsight(!showInsight)}
          >
            {showInsight ? <PanelRightClose className="h-4 w-4" /> : <PanelRight className="h-4 w-4" />}
            IA
          </Button>
        </div>
      </ModuleCockpitHeader>

      {syncResult && (
        <div className="text-xs text-muted-foreground bg-muted/30 rounded-md px-3 py-2">
          {syncResult.message}
        </div>
      )}

      <div className="flex gap-6">
        <div className="flex-1 min-w-0 space-y-4">
          {/* Synthèse visuelle */}
          <DraggableModuleGrid storageKey="rh">
            <Card>
              <CardContent className="pt-4 flex flex-col items-center">
                <div className="flex flex-col items-center">
                  <p className="text-3xl font-black" style={{ color: score >= 70 ? "hsl(152,60%,40%)" : score >= 40 ? "hsl(25,87%,54%)" : "hsl(0,72%,50%)" }}>{score}%</p>
                  <p className="text-xs text-muted-foreground mt-1">Score RH</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Effectifs actifs</p>
                <p className="text-2xl font-bold text-foreground">{empStats?.total ?? 0}</p>
                <p className="text-xs text-muted-foreground">{empStats?.directions ?? 0} directions</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Taux présence</p>
                <p className="text-2xl font-bold text-foreground">{Math.round(empStats?.avgPresence ?? 0)}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Taux formation</p>
                <p className="text-2xl font-bold text-foreground">{Math.round(empStats?.avgTraining ?? 0)}%</p>
              </CardContent>
            </Card>
          </DraggableModuleGrid>

          {/* Tabs — consolidated from 6 to 3 groups */}
          <Tabs defaultValue="effectifs">
            <TabsList>
              <TabsTrigger value="effectifs">Effectifs & Organigramme</TabsTrigger>
              <TabsTrigger value="performance">Performance & Formation</TabsTrigger>
              <TabsTrigger value="gestion">Coûts & Annuaire</TabsTrigger>
            </TabsList>

            {/* Group 1: Effectifs & Organigramme */}
            <TabsContent value="effectifs" className="space-y-6">
              <RhEffectifsTab />
              <RhOrganigrammeTab />
            </TabsContent>

            {/* Group 2: Performance & Formation */}
            <TabsContent value="performance" className="space-y-6">
              <RhPerformanceTab />
              <RhFormationTab />
            </TabsContent>

            {/* Group 3: Coûts & Annuaire */}
            <TabsContent value="gestion" className="space-y-6">
              <RhCoutsTab />
              <RhAnnuaireTab />
            </TabsContent>
          </Tabs>
        </div>

        {/* IA Panel — hidden by default */}
        {showInsight && (
          <div className="hidden lg:block w-[300px] flex-shrink-0 animate-fade-in">
            <ModuleInsightPanel
              moduleLabel="RH"
              moduleQuestion="Avons-nous la capacité d'exécuter ?"
              score={score}
              scoreLabel="Score capacité RH"
              alerts={[
                ...(empStats?.avgPresence ?? 100) < 85 ? [{ text: 'Taux de présence en dessous du seuil', severity: 'warning' as const }] : [],
                ...(empStats?.avgTraining ?? 100) < 30 ? [{ text: 'Taux de formation critique', severity: 'critical' as const }] : [],
              ]}
              recommendations={[
                'Identifier les directions sous-performantes',
                'Renforcer le plan de formation',
                'Compléter la synchronisation D365',
              ]}
              actions={[
                { label: 'Voir organigramme', screenId: 'rh' },
              ]}
              aiContext={aiContext}
            />
          </div>
        )}
      </div>
    </div>
  );
}
