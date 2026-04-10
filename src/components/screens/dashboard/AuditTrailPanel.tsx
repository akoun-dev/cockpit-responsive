import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { History, ArrowRight, FileSpreadsheet, CalendarIcon, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';

const PAGE_SIZE = 20;

interface AuditEntry {
  id: string;
  table_name: string;
  record_id: string;
  action: string;
  changed_by: string | null;
  changed_at: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  changed_fields: string[] | null;
}

const TABLE_LABELS: Record<string, string> = {
  kpi_values: 'KPI',
  pending_decisions: 'Décision',
};

const FIELD_LABELS: Record<string, string> = {
  value_num: 'Valeur numérique',
  value_text: 'Valeur texte',
  target_num: 'Cible',
  status: 'Statut',
  notes: 'Notes',
  priority: 'Priorité',
  processing_notes: 'Notes de traitement',
};

function formatValue(val: unknown): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'number') return val.toLocaleString('fr-FR');
  return String(val);
}

export function AuditTrailPanel() {
  const [tableFilter, setTableFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [page, setPage] = useState(0);

  const hasFilters = tableFilter !== 'all' || userFilter !== 'all' || dateFrom || dateTo;

  function resetFilters() {
    setTableFilter('all');
    setUserFilter('all');
    setDateFrom(undefined);
    setDateTo(undefined);
    setPage(0);
  }

  function handleFilterChange<T>(setter: (v: T) => void) {
    return (v: T) => { setter(v); setPage(0); };
  }

  // Fetch users who have made changes
  const { data: users } = useQuery({
    queryKey: ['audit-trail-users'],
    queryFn: async () => {
      const { data } = await supabase
        .from('users_profiles')
        .select('id, full_name')
        .order('full_name');
      return data ?? [];
    },
    staleTime: 60_000,
  });

  async function exportAuditToExcel() {
    if (!entries || entries.length === 0) return;
    const XLSX = await import('xlsx');
    const rows = entries.flatMap((entry) => {
      const label =
        entry.table_name === 'kpi_values'
          ? (entry.new_values?.kpi_label as string) ?? (entry.old_values?.kpi_label as string) ?? 'KPI'
          : (entry.new_values?.problem as string) ?? (entry.old_values?.problem as string) ?? 'Décision';
      const fields = entry.changed_fields ?? [];
      const userName = users?.find((u) => u.id === entry.changed_by)?.full_name ?? '—';
      if (fields.length === 0) {
        return [{
          Date: format(new Date(entry.changed_at), 'dd/MM/yyyy HH:mm', { locale: fr }),
          Table: TABLE_LABELS[entry.table_name] ?? entry.table_name,
          Action: entry.action,
          Utilisateur: userName,
          'Code / Libellé': label,
          'Champ modifié': '',
          'Ancienne valeur': '',
          'Nouvelle valeur': '',
        }];
      }
      return fields.map((field) => ({
        Date: format(new Date(entry.changed_at), 'dd/MM/yyyy HH:mm', { locale: fr }),
        Table: TABLE_LABELS[entry.table_name] ?? entry.table_name,
        Action: entry.action,
        Utilisateur: userName,
        'Code / Libellé': label,
        'Champ modifié': FIELD_LABELS[field] ?? field,
        'Ancienne valeur': formatValue(entry.old_values?.[field]),
        'Nouvelle valeur': formatValue(entry.new_values?.[field]),
      }));
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const cols = Object.keys(rows[0]);
    ws['!cols'] = cols.map((c) => ({
      wch: Math.max(c.length, ...rows.map((r) => String((r as Record<string, unknown>)[c] ?? '').length)) + 2,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Audit Trail');
    XLSX.writeFile(wb, `ANSUT_Audit_Trail_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  const { data: queryResult, isLoading } = useQuery({
    queryKey: ['audit-trail', tableFilter, userFilter, dateFrom?.toISOString(), dateTo?.toISOString(), page],
    queryFn: async () => {
      let q = supabase
        .from('audit_trail')
        .select('*', { count: 'exact' })
        .order('changed_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (tableFilter !== 'all') q = q.eq('table_name', tableFilter);
      if (userFilter !== 'all') q = q.eq('changed_by', userFilter);
      if (dateFrom) q = q.gte('changed_at', dateFrom.toISOString());
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        q = q.lte('changed_at', end.toISOString());
      }
      const { data, error, count } = await q;
      if (error) throw error;
      return { entries: (data ?? []) as AuditEntry[], total: count ?? 0 };
    },
    staleTime: 30_000,
  });

  const entries = queryResult?.entries;
  const totalCount = queryResult?.total ?? 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-lg flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            Piste d'audit
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={tableFilter} onValueChange={handleFilterChange(setTableFilter)}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tout</SelectItem>
                <SelectItem value="kpi_values">KPI</SelectItem>
                <SelectItem value="pending_decisions">Décisions</SelectItem>
              </SelectContent>
            </Select>
            <Select value={userFilter} onValueChange={handleFilterChange(setUserFilter)}>
              <SelectTrigger className="w-36 h-8 text-xs">
                <SelectValue placeholder="Utilisateur" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les utilisateurs</SelectItem>
                {users?.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={exportAuditToExcel}
                  disabled={!entries || entries.length === 0}
                >
                  <FileSpreadsheet className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Exporter en Excel</TooltipContent>
            </Tooltip>
          </div>
        </div>
        {/* Date range filters */}
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <span className="text-xs text-muted-foreground">Du</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("h-8 w-[130px] justify-start text-left text-xs font-normal", !dateFrom && "text-muted-foreground")}>
                <CalendarIcon className="mr-1 h-3 w-3" />
                {dateFrom ? format(dateFrom, 'dd/MM/yyyy') : 'Début'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateFrom} onSelect={handleFilterChange(setDateFrom)} initialFocus className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <span className="text-xs text-muted-foreground">Au</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("h-8 w-[130px] justify-start text-left text-xs font-normal", !dateTo && "text-muted-foreground")}>
                <CalendarIcon className="mr-1 h-3 w-3" />
                {dateTo ? format(dateTo, 'dd/MM/yyyy') : 'Fin'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateTo} onSelect={handleFilterChange(setDateTo)} initialFocus className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          {hasFilters && (
            <Button variant="link" size="sm" className="h-8 text-xs px-2" onClick={resetFilters}>
              <RotateCcw className="h-3 w-3 mr-1" />
              Réinitialiser
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : !entries || entries.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Aucune modification enregistrée
          </p>
        ) : (
          <>
            <ScrollArea className="h-[500px]">
              <div className="space-y-3 pr-3">
                {entries.map((entry) => {
                  const label =
                    entry.table_name === 'kpi_values'
                      ? (entry.new_values?.kpi_label as string) ?? (entry.old_values?.kpi_label as string) ?? 'KPI'
                      : (entry.new_values?.problem as string) ?? (entry.old_values?.problem as string) ?? 'Décision';
                  const userName = users?.find((u) => u.id === entry.changed_by)?.full_name;

                  return (
                    <div key={entry.id} className="rounded-lg border bg-card p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge variant="outline" className="shrink-0 text-xs">
                            {TABLE_LABELS[entry.table_name] ?? entry.table_name}
                          </Badge>
                          <span className="text-sm font-medium text-foreground truncate">
                            {label.length > 60 ? label.slice(0, 60) + '…' : label}
                          </span>
                        </div>
                        <div className="flex flex-col items-end shrink-0">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {format(new Date(entry.changed_at), 'dd/MM/yy HH:mm', { locale: fr })}
                          </span>
                          {userName && (
                            <span className="text-xs text-muted-foreground">{userName}</span>
                          )}
                        </div>
                      </div>

                      {entry.changed_fields && entry.changed_fields.length > 0 && (
                        <div className="space-y-1">
                          {entry.changed_fields.map((field) => {
                            const oldVal = entry.old_values?.[field];
                            const newVal = entry.new_values?.[field];
                            return (
                              <div key={field} className="flex items-center gap-2 text-xs">
                                <span className="text-muted-foreground font-medium min-w-[100px]">
                                  {FIELD_LABELS[field] ?? field}
                                </span>
                                <span className="text-muted-foreground line-through">
                                  {formatValue(oldVal)}
                                </span>
                                <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                <span className="text-foreground font-medium">
                                  {formatValue(newVal)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t mt-3">
                <span className="text-xs text-muted-foreground">
                  {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} sur {totalCount}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-xs text-muted-foreground px-2">
                    {page + 1} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
