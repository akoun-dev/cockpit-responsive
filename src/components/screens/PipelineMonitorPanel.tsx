import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Activity, CheckCircle2, XCircle, Clock, RefreshCw,
  Database, ArrowDownToLine, FileCheck2, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

interface SyncRecord {
  id: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  total_count: number | null;
  synced_count: number | null;
  vendor_count: number | null;
  invoice_count: number | null;
  payment_count: number | null;
  bc_count: number | null;
  error_messages: string[] | null;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  completed: { label: 'Terminé', color: 'text-ansut-success', icon: <CheckCircle2 className="h-4 w-4" /> },
  running: { label: 'En cours', color: 'text-primary', icon: <Loader2 className="h-4 w-4 animate-spin" /> },
  failed: { label: 'Échoué', color: 'text-destructive', icon: <XCircle className="h-4 w-4" /> },
};

/** DATA-02: ETL connectors loaded dynamically from data_sources table */
interface DataSource {
  id: string;
  name: string;
  type: string;
  bloc: string;
  url: string | null;
  status: string;
  frequency: string;
  responsible: string | null;
  last_verified_at: string | null;
}

export function PipelineMonitorPanel() {
  const [history, setHistory] = useState<SyncRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [connectors, setConnectors] = useState<DataSource[]>([]);

  useEffect(() => {
    (async () => {
      const [histRes, srcRes] = await Promise.all([
        supabase.from('d365_sync_history').select('*').order('started_at', { ascending: false }).limit(10),
        supabase.from('data_sources').select('*').order('name'),
      ]);
      if (histRes.data) setHistory(histRes.data as unknown as SyncRecord[]);
      if (srcRes.data) setConnectors(srcRes.data as unknown as DataSource[]);
      setLoading(false);
    })();
  }, []);

  const lastSync = history[0];
  const successRate = useMemo(() => {
    if (history.length === 0) return 0;
    const ok = history.filter((h) => h.status === 'completed').length;
    return Math.round((ok / history.length) * 100);
  }, [history]);

  const activeConnectors = connectors.filter((c) => c.status === 'active');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Activity className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Pipeline de Données</h1>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Dernière synchronisation</p>
            <p className="text-lg font-bold text-foreground">
              {lastSync
                ? new Date(lastSync.started_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                : 'Aucune'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Taux de réussite</p>
            <div className="flex items-center gap-2">
              <p className="text-lg font-bold text-foreground">{successRate}%</p>
              <Progress value={successRate} className="flex-1 h-2" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Enregistrements traités</p>
            <p className="text-lg font-bold text-foreground">
              {lastSync?.synced_count?.toLocaleString('fr-FR') ?? '0'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Connecteurs actifs</p>
        <p className="text-lg font-bold text-foreground">{activeConnectors.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* DATA-02: ETL Connectors */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ArrowDownToLine className="h-5 w-5 text-primary" />
            Connecteurs ETL
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {connectors.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.bloc} · {c.type} · {c.frequency}
                    </p>
                  </div>
                </div>
                <Badge variant={c.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                  {c.status === 'active' ? 'Actif' : 'Inactif'}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* DATA-07: Sync History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Historique des synchronisations
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground py-4">Chargement...</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">Aucun historique disponible.</p>
          ) : (
            <div className="space-y-2">
              {history.map((h) => {
                const cfg = STATUS_CONFIG[h.status] ?? STATUS_CONFIG.running;
                return (
                  <div key={h.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <span className={cfg.color}>{cfg.icon}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-foreground">{cfg.label}</p>
                          {h.duration_ms && (
                            <span className="text-xs text-muted-foreground">
                              {(h.duration_ms / 1000).toFixed(1)}s
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(h.started_at).toLocaleDateString('fr-FR', {
                            day: '2-digit', month: 'short', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                          {h.synced_count != null && ` · ${h.synced_count} enregistrements`}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {h.vendor_count != null && h.vendor_count > 0 && (
                        <Badge variant="outline" className="text-xs">
                          {h.vendor_count} fourn.
                        </Badge>
                      )}
                      {h.invoice_count != null && h.invoice_count > 0 && (
                        <Badge variant="outline" className="text-xs">
                          {h.invoice_count} fact.
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* DATA-08: Validation rules summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-primary" />
            Règles de validation actives
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { rule: 'Valeurs KPI % entre 0 et 200', scope: 'kpi_values', trigger: 'trg_validate_kpi_values' },
              { rule: 'Statut KPI valide (green/orange/red/neutral)', scope: 'kpi_values', trigger: 'trg_validate_kpi_values' },
              { rule: 'Période année entre 2020 et 2035', scope: 'kpi_values', trigger: 'trg_validate_kpi_values' },
              { rule: 'Trimestre entre 1 et 4', scope: 'kpi_values', trigger: 'trg_validate_kpi_values' },
              { rule: 'Mois entre 1 et 12', scope: 'kpi_values', trigger: 'trg_validate_kpi_values' },
              { rule: 'Alerte auto si statut rouge', scope: 'kpi_values', trigger: 'generate_red_alert' },
              { rule: 'Audit trail sur modification KPI', scope: 'kpi_values', trigger: 'audit_kpi_values_changes' },
              { rule: 'Matricule employé unique', scope: 'employees', trigger: 'UNIQUE constraint' },
              { rule: 'Référence P2P unique', scope: 'p2p_timeline', trigger: 'UNIQUE constraint' },
            ].map((v) => (
              <div key={v.rule} className="flex items-center justify-between rounded border px-3 py-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-ansut-success shrink-0" />
                  <span className="text-sm text-foreground">{v.rule}</span>
                </div>
                <Badge variant="secondary" className="text-xs font-mono">
                  {v.scope}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
