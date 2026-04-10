import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { History, CheckCircle2, Clock, XCircle, AlertTriangle, FileEdit, ArrowUpCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DecisionDetailDialog } from './DecisionDetailDialog';
import type { Tables } from '@/integrations/supabase/types';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';

type Decision = Tables<'pending_decisions'>;

const STATUS_OPTIONS = [
  { value: 'all', label: 'Tous les statuts' },
  { value: 'draft', label: 'Brouillon' },
  { value: 'submitted', label: 'Soumis' },
  { value: 'pending', label: 'En attente' },
  { value: 'approved', label: 'Approuvé' },
  { value: 'reported', label: 'Reporté' },
  { value: 'rejected', label: 'Rejeté' },
];

const STATUS_BADGE: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: 'Brouillon', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-300', icon: <FileEdit className="h-3 w-3" /> },
  submitted: { label: 'Soumis', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300', icon: <ArrowUpCircle className="h-3 w-3" /> },
  approved: { label: 'Approuvé', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300', icon: <CheckCircle2 className="h-3 w-3" /> },
  reported: { label: 'Reporté', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300', icon: <Clock className="h-3 w-3" /> },
  rejected: { label: 'Rejeté', color: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300', icon: <XCircle className="h-3 w-3" /> },
  pending: { label: 'En attente', color: 'bg-muted text-muted-foreground', icon: <AlertTriangle className="h-3 w-3" /> },
};

const PRIORITY_BADGE: Record<string, string> = {
  high: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  low: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
};

export function HistoriqueDecisionsScreen() {
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<Decision | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => { fetchDecisions(); }, [statusFilter]);

  async function fetchDecisions() {
    setLoading(true);
    let q = supabase.from('pending_decisions').select('*').order('created_at', { ascending: false });
    if (statusFilter !== 'all') q = q.eq('status', statusFilter);
    const { data } = await q;
    setDecisions((data ?? []) as Decision[]);
    setLoading(false);
  }

  function openDetail(d: Decision) {
    setSelected(d);
    setDialogOpen(true);
  }

  const counts = {
    total: decisions.length,
    draft: decisions.filter(d => d.status === 'draft').length,
    submitted: decisions.filter(d => d.status === 'submitted').length,
    pending: decisions.filter(d => d.status === 'pending').length,
    approved: decisions.filter(d => d.status === 'approved').length,
    reported: decisions.filter(d => d.status === 'reported').length,
    rejected: decisions.filter(d => d.status === 'rejected').length,
  };

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="historique_decisions"
        moduleLabel="Historique des Décisions"
        moduleIcon={<History className="h-5 w-5 text-primary" />}
        moduleSummary={`${counts.total} décisions · ${counts.pending} en attente · ${counts.approved} approuvées`}
      />

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <StatCard label="Total" value={counts.total} />
        <StatCard label="Brouillon" value={counts.draft} color="text-slate-600" />
        <StatCard label="Soumis" value={counts.submitted} color="text-blue-600" />
        <StatCard label="En attente" value={counts.pending} color="text-muted-foreground" />
        <StatCard label="Approuvées" value={counts.approved} color="text-emerald-600" />
        <StatCard label="Reportées" value={counts.reported} color="text-amber-600" />
        <StatCard label="Rejetées" value={counts.rejected} color="text-red-600" />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map(o => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead className="min-w-[200px]">Situation</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Priorité</TableHead>
                <TableHead>Responsable</TableHead>
                <TableHead>Axe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {decisions.map((d) => {
                const s = STATUS_BADGE[d.status ?? 'pending'] ?? STATUS_BADGE.pending;
                const pColor = PRIORITY_BADGE[d.priority ?? 'medium'] ?? PRIORITY_BADGE.medium;
                return (
                  <TableRow key={d.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openDetail(d)}>
                    <TableCell className="text-sm whitespace-nowrap">
                      {format(new Date(d.created_at), 'dd/MM/yy', { locale: fr })}
                    </TableCell>
                    <TableCell className="text-sm max-w-[300px] truncate">{d.situation}</TableCell>
                    <TableCell>
                      <Badge className={`${s.color} gap-1`}>{s.icon}{s.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={pColor}>{(d.priority ?? 'medium').charAt(0).toUpperCase() + (d.priority ?? 'medium').slice(1)}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{d.responsible_name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground truncate max-w-[150px]">{d.strategic_axis}</TableCell>
                  </TableRow>
                );
              })}
              {decisions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    Aucune décision trouvée
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <DecisionDetailDialog
        decision={selected}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onStatusChange={fetchDecisions}
      />
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-2xl font-bold ${color ?? 'text-foreground'}`}>{value}</p>
    </div>
  );
}
