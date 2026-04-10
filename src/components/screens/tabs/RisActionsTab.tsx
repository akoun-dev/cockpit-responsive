import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataTable, SkeletonKpi } from '@/components/kpi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { RiskActionFormDialog } from '@/components/screens/risque/RiskActionFormDialog';

export function RisActionsTab() {
  const [addOpen, setAddOpen] = useState(false);
  const [selectedRiskId, setSelectedRiskId] = useState<string | null>(null);
  const { data: actions, isLoading } = useQuery({
    queryKey: ['risk_actions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('risk_actions')
        .select('*, risks!inner(reference, name)')
        .order('reference');
      if (error) throw error;
      return data;
    },
  });

  const { data: risksList } = useQuery({
    queryKey: ['risks_list_for_actions'],
    queryFn: async () => {
      const { data, error } = await supabase.from('risks').select('id, reference, name').order('reference');
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) return <SkeletonKpi variant="chart" />;

  const statusBadge = (s: string | null) => {
    const map: Record<string, { label: string; cls: string }> = {
      completed: { label: 'Terminé', cls: 'bg-emerald-500/10 text-emerald-700' },
      in_progress: { label: 'En cours', cls: 'bg-blue-500/10 text-blue-700' },
      planned: { label: 'Planifié', cls: 'bg-muted text-muted-foreground' },
      overdue: { label: 'En retard', cls: 'bg-red-500/10 text-red-700' },
    };
    const m = map[s ?? ''] ?? map.planned;
    return <Badge variant="outline" className={m.cls}>{m.label}</Badge>;
  };

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    try { return format(new Date(d), 'dd/MM/yyyy', { locale: fr }); } catch { return d; }
  };

  const rows = (actions ?? []).map((a) => {
    const joined = a.risks as unknown as { reference: string; name: string } | null;
    return {
      ...a,
      risk_ref: joined?.reference ?? '',
      risk_name: joined?.name ?? '',
    };
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Select value={selectedRiskId ?? ''} onValueChange={v => setSelectedRiskId(v || null)}>
          <SelectTrigger className="w-64"><SelectValue placeholder="Sélectionner un risque" /></SelectTrigger>
          <SelectContent>
            {(risksList ?? []).map(r => <SelectItem key={r.id} value={r.id}>{r.reference} — {r.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => setAddOpen(true)} disabled={!selectedRiskId}>
          <Plus className="h-4 w-4 mr-1" />Ajouter une action
        </Button>
      </div>
    <DataTable
      columns={[
        { key: 'reference' as const, header: 'Réf.' },
        { key: 'title' as const, header: 'Action' },
        { key: 'risk_ref' as const, header: 'Risque' },
        { key: 'action_type' as const, header: 'Type' },
        { key: 'responsible_name' as const, header: 'Responsable' },
        {
          key: 'progress' as const,
          header: 'Avancement',
          render: (v) => (
            <div className="flex items-center gap-2 min-w-[120px]">
              <Progress value={Number(v) || 0} className="h-2 flex-1" />
              <span className="text-xs font-medium">{String(v ?? 0)}%</span>
            </div>
          ),
        },
        { key: 'due_date' as const, header: 'Échéance', render: (v) => fmtDate(v as string) },
        { key: 'status' as const, header: 'Statut', render: (v) => statusBadge(v as string) },
      ]}
      data={rows as unknown as Record<string, unknown>[]}
      emptyMessage="Aucune action de mitigation enregistrée"
      pageSize={10}
    />
    <RiskActionFormDialog
      riskId={selectedRiskId}
      riskReference={(risksList ?? []).find(r => r.id === selectedRiskId)?.reference ?? ''}
      open={addOpen}
      onOpenChange={setAddOpen}
    />
    </div>
  );
}
