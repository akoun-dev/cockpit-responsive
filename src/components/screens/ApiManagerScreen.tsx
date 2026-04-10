import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Wifi, WifiOff, RefreshCw, Settings, Activity, AlertCircle } from 'lucide-react';

interface Integration {
  id: string;
  name: string;
  provider: string;
  status: 'connected' | 'disconnected' | 'error';
  lastSync: string | null;
  errorCount: number;
  details: string;
}

export function ApiManagerScreen() {
  const { data: healthStatus } = useQuery({
    queryKey: ['d365_health'],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'health' } });
        if (error) return { status: 'offline' };
        return data;
      } catch {
        return { status: 'offline' };
      }
    },
    refetchInterval: 60000,
  });

  const { data: syncHistory = [] } = useQuery({
    queryKey: ['d365_sync_history'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('d365_sync_history')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  const isOnline = healthStatus?.status === 'online';

  const integrations: Integration[] = [
    {
      id: 'd365',
      name: 'Dynamics 365',
      provider: 'Microsoft',
      status: isOnline ? 'connected' : 'disconnected',
      lastSync: syncHistory[0]?.started_at ?? null,
      errorCount: syncHistory.filter((s) => s.status === 'error').length,
      details: `${syncHistory.length} synchronisations récentes`,
    },
    {
      id: 'maps',
      name: 'Leaflet Maps',
      provider: 'OpenStreetMap',
      status: 'connected',
      lastSync: null,
      errorCount: 0,
      details: 'Cartographie interactive',
    },
    {
      id: 'ai',
      name: 'Lovable AI',
      provider: 'Lovable Cloud',
      status: 'connected',
      lastSync: null,
      errorCount: 0,
      details: 'Assistant IA SUTA',
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">API Manager</h1>
      <p className="text-muted-foreground">Gestion des intégrations et connexions externes.</p>

      {/* Integration cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((integ) => (
          <Card key={integ.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">{integ.name}</CardTitle>
                <Badge
                  variant={integ.status === 'connected' ? 'default' : 'destructive'}
                  className="text-xs gap-1"
                >
                  {integ.status === 'connected' ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  {integ.status === 'connected' ? 'Connecté' : 'Hors ligne'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">{integ.provider}</p>
              <p className="text-sm">{integ.details}</p>
              {integ.lastSync && (
                <p className="text-xs text-muted-foreground">
                  Dernière sync : {new Date(integ.lastSync).toLocaleString('fr-FR')}
                </p>
              )}
              {integ.errorCount > 0 && (
                <div className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" />
                  {integ.errorCount} erreur(s) récente(s)
                </div>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="gap-1">
                  <Settings className="h-3 w-3" /> Configurer
                </Button>
                <Button size="sm" variant="outline" className="gap-1">
                  <Activity className="h-3 w-3" /> Statistiques
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sync history */}
      {syncHistory.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Historique des synchronisations</h2>
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="text-left p-3 font-medium">Date</th>
                      <th className="text-left p-3 font-medium">Statut</th>
                      <th className="text-left p-3 font-medium">Durée</th>
                      <th className="text-left p-3 font-medium">Enregistrements</th>
                    </tr>
                  </thead>
                  <tbody>
                    {syncHistory.slice(0, 5).map((s) => (
                      <tr key={s.id} className="border-b hover:bg-muted/30">
                        <td className="p-3 text-xs">
                          {new Date(s.started_at).toLocaleString('fr-FR')}
                        </td>
                        <td className="p-3">
                          <Badge variant={s.status === 'completed' ? 'default' : s.status === 'error' ? 'destructive' : 'secondary'} className="text-xs">
                            {s.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-xs">{s.duration_ms ? `${(s.duration_ms / 1000).toFixed(1)}s` : '-'}</td>
                        <td className="p-3 text-xs">{s.synced_count ?? 0} / {s.total_count ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
