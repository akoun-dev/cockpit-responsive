import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock, CheckCircle2, AlertTriangle, XCircle, RefreshCw, Wifi, WifiOff, Users, ShoppingCart, BarChart3, Activity } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const statusConfig: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  success: { icon: CheckCircle2, color: 'text-emerald-600', label: 'Succès' },
  partial: { icon: AlertTriangle, color: 'text-orange-600', label: 'Partiel' },
  error: { icon: XCircle, color: 'text-destructive', label: 'Erreur' },
  running: { icon: RefreshCw, color: 'text-primary', label: 'En cours' },
};

const typeLabels: Record<string, string> = {
  p2p: 'P2P (Achats)',
  hr: 'Ressources Humaines',
  finance: 'Finance (VendTrans)',
};

const scheduleLabels: Record<string, string> = {
  p2p: 'Toutes les 6h',
  hr: 'Quotidien à 02h UTC',
  finance: 'Quotidien à 03h UTC',
};

interface SyncResult {
  type: string;
  message: string;
  details?: Record<string, unknown>;
  errors?: string[];
  duration?: number;
}

export function SyncStatusPanel() {
  const queryClient = useQueryClient();
  const [healthResult, setHealthResult] = useState<{ status: string; latency?: number; details?: Record<string, string | number> } | null>(null);
  const [lastSyncResult, setLastSyncResult] = useState<SyncResult | null>(null);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['sync-schedule-log'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('d365_sync_history')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
    refetchInterval: 30000,
  });

  // Health check mutation
  const healthMutation = useMutation({
    mutationFn: async () => {
      const start = Date.now();
      const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'health' } });
      const latency = Date.now() - start;
      if (error) throw new Error(error.message);
      return { ...data, latency };
    },
    onSuccess: (data) => {
      const status = data?.status || data?.result?.status || 'unknown';
      setHealthResult({ status, latency: data.latency, details: data?.result || data });
      toast.success(status === 'online' ? 'D365 connecté' : 'D365 hors ligne');
    },
    onError: (e) => {
      setHealthResult({ status: 'offline' });
      toast.error(`Test connexion échoué: ${e.message}`);
    },
  });

  const makeSyncHandlers = (label: string) => ({
    onSuccess: (data: any) => {
      const result = data?.result || data;
      setLastSyncResult({
        type: label,
        message: result?.message || 'Synchronisation terminée',
        details: result?.details || result?.counts,
        errors: result?.errors,
        duration: result?.duration_ms,
      });
      toast.success(`${label}: ${result?.message || 'Terminé'}`);
      queryClient.invalidateQueries({ queryKey: ['sync-schedule-log'] });
      queryClient.invalidateQueries({ queryKey: ['d365_health'] });
    },
    onError: (e: Error) => {
      setLastSyncResult({ type: label, message: `Erreur: ${e.message}`, errors: [e.message] });
      toast.error(`${label}: ${e.message}`);
    },
  });

  const syncP2P = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'sync' } });
      if (error) throw new Error(error.message);
      return data;
    },
    ...makeSyncHandlers('P2P'),
  });

  const syncHR = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'sync-hr' } });
      if (error) throw new Error(error.message);
      return data;
    },
    ...makeSyncHandlers('RH'),
  });

  const syncFinance = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'sync-finance' } });
      if (error) throw new Error(error.message);
      return data;
    },
    ...makeSyncHandlers('Finance'),
  });

  const anySyncing = syncP2P.isPending || syncHR.isPending || syncFinance.isPending;

  // Get latest per type
  const latestByType = ['p2p', 'hr', 'finance'].map(type => {
    const latest = logs.find((l: any) => l.sync_type === type || (type === 'p2p' && !l.sync_type));
    return { type, latest };
  });

  if (isLoading) {
    return <Skeleton className="h-40 rounded-lg" />;
  }

  return (
    <div className="space-y-4">
      {/* Actions bar */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Test & Synchronisation D365
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => healthMutation.mutate()}
              disabled={healthMutation.isPending}
              className="gap-2"
            >
              {healthMutation.isPending ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wifi className="h-3.5 w-3.5" />
              )}
              Tester la connexion
            </Button>

            <div className="w-px h-6 bg-border" />

            <Button
              size="sm"
              variant="outline"
              onClick={() => syncP2P.mutate()}
              disabled={anySyncing}
              className="gap-2"
            >
              <ShoppingCart className={cn('h-3.5 w-3.5', syncP2P.isPending && 'animate-spin')} />
              {syncP2P.isPending ? 'Sync P2P…' : 'Sync P2P'}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => syncHR.mutate()}
              disabled={anySyncing}
              className="gap-2"
            >
              <Users className={cn('h-3.5 w-3.5', syncHR.isPending && 'animate-spin')} />
              {syncHR.isPending ? 'Sync RH…' : 'Sync RH'}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => syncFinance.mutate()}
              disabled={anySyncing}
              className="gap-2"
            >
              <BarChart3 className={cn('h-3.5 w-3.5', syncFinance.isPending && 'animate-spin')} />
              {syncFinance.isPending ? 'Sync Finance…' : 'Sync Finance'}
            </Button>
          </div>

          {/* Health result */}
          {healthResult && (
            <div className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-xs border',
              healthResult.status === 'online' ? 'bg-accent/50 border-accent' : 'bg-destructive/10 border-destructive/30'
            )}>
              {healthResult.status === 'online' ? (
                <Wifi className="h-4 w-4 text-primary" />
              ) : (
                <WifiOff className="h-4 w-4 text-destructive" />
              )}
              <span className="font-medium">
                {healthResult.status === 'online' ? 'D365 Connecté' : 'D365 Hors ligne'}
              </span>
              {healthResult.latency && (
                <Badge variant="outline" className="text-xs">{healthResult.latency}ms</Badge>
              )}
              {healthResult.details?.oauth_version && (
                <Badge variant="outline" className="text-xs">OAuth {String(healthResult.details.oauth_version)}</Badge>
              )}
              {healthResult.details?.base_url && (
                <span className="text-muted-foreground truncate max-w-[200px]">{String(healthResult.details.base_url)}</span>
              )}
            </div>
          )}

          {/* Sync result */}
          {lastSyncResult && (
            <div className={cn(
              'rounded-md px-3 py-2 text-xs border space-y-1',
              lastSyncResult.errors?.length ? 'bg-destructive/10 border-destructive/30' : 'bg-muted/30 border-border'
            )}>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary" className="text-xs">{lastSyncResult.type}</Badge>
                <span className="font-medium">{lastSyncResult.message}</span>
                {lastSyncResult.duration && (
                  <Badge variant="outline" className="text-xs">{(lastSyncResult.duration / 1000).toFixed(1)}s</Badge>
                )}
              </div>
              {lastSyncResult.details && (
                <div className="flex gap-2 flex-wrap">
                  {Object.entries(lastSyncResult.details).map(([k, v]) => (
                    <Badge key={k} variant="outline" className="text-xs">{k}: {String(v)}</Badge>
                  ))}
                </div>
              )}
              {lastSyncResult.errors?.length ? (
                <div className="text-destructive mt-1">
                  {lastSyncResult.errors.map((e, i) => <p key={i}>⚠ {e}</p>)}
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status overview */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Synchronisations D365 planifiées
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {latestByType.map(({ type, latest }) => {
              const cfg = latest ? statusConfig[latest.status] || statusConfig.error : null;
              const Icon = cfg?.icon || Clock;
              return (
                <div key={type} className="border rounded-lg p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{typeLabels[type]}</span>
                    <Badge variant="outline" className="text-xs">{scheduleLabels[type]}</Badge>
                  </div>
                  {latest ? (
                    <>
                      <div className="flex items-center gap-1.5">
                        <Icon className={`h-3.5 w-3.5 ${cfg?.color}`} />
                        <span className={`text-xs font-medium ${cfg?.color}`}>{cfg?.label}</span>
                        <span className="text-xs text-muted-foreground ml-auto">
                          {latest.synced_count}/{latest.total_count}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {latest.completed_at
                          ? formatDistanceToNow(new Date(latest.completed_at), { addSuffix: true, locale: fr })
                          : 'En cours…'}
                        {latest.duration_ms ? ` (${(latest.duration_ms / 1000).toFixed(1)}s)` : ''}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">Aucune exécution</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Recent log table */}
          {logs.length > 0 && (
            <div className="overflow-auto max-h-[250px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Statut</TableHead>
                    <TableHead>Résultat</TableHead>
                    <TableHead>Durée</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Source</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log: any) => {
                    const cfg = statusConfig[log.status] || statusConfig.error;
                    const Icon = cfg.icon;
                    return (
                      <TableRow key={log.id}>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Icon className={`h-3 w-3 ${cfg.color}`} />
                            <span className={`text-xs ${cfg.color}`}>{cfg.label}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">{log.synced_count}/{log.total_count}</TableCell>
                        <TableCell className="text-xs">{log.duration_ms ? `${(log.duration_ms / 1000).toFixed(1)}s` : '—'}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {log.completed_at ? new Date(log.completed_at).toLocaleString('fr-FR') : '…'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {log.triggered_by ? '👤 Manuel' : '⏰ Auto'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
