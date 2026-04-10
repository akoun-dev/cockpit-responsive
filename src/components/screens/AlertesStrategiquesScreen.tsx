import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Siren, CheckCircle2, Clock, AlertTriangle, X, MessageSquare, Sparkles, Loader2 } from 'lucide-react';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from 'sonner';

interface StrategicAlert {
  id: string;
  kpi_code: string;
  kpi_label: string;
  alert_type: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

/** UX-10 — Strategic alerts with acknowledgement workflow */
export function AlertesStrategiquesScreen() {
  const [alerts, setAlerts] = useState<StrategicAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [ackNote, setAckNote] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [aiAdvice, setAiAdvice] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState<Record<string, boolean>>({});

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('kpi_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (filter === 'unread') q = q.eq('is_read', false);
    if (filter === 'read') q = q.eq('is_read', true);

    const { data } = await q;
    setAlerts((data as StrategicAlert[]) ?? []);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleAcknowledge = async (id: string) => {
    const note = ackNote[id] || '';
    const { error } = await supabase
      .from('kpi_alerts')
      .update({ is_read: true })
      .eq('id', id);

    if (error) {
      toast.error('Erreur lors de l\'acquittement');
      return;
    }
    toast.success('Alerte acquittée');
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, is_read: true } : a)));
  };

  const handleAskSuta = async (alert: StrategicAlert) => {
    setAiLoading((prev) => ({ ...prev, [alert.id]: true }));
    try {
      const { data, error } = await supabase.functions.invoke('module-analysis', {
        body: {
          module: 'alerte_strategique',
          data: {
            kpi_code: alert.kpi_code,
            kpi_label: alert.kpi_label,
            alert_type: alert.alert_type,
            message: alert.message,
          },
        },
      });
      const raw = data?.result?.data ?? data?.result;
      const advice = raw?.recommendation ?? raw?.recommandation ?? 'Analyse en cours de calibration.';
      setAiAdvice((prev) => ({ ...prev, [alert.id]: advice }));
    } catch {
      setAiAdvice((prev) => ({ ...prev, [alert.id]: 'Impossible de générer une recommandation pour le moment.' }));
    }
    setAiLoading((prev) => ({ ...prev, [alert.id]: false }));
  };

  const unreadCount = alerts.filter((a) => !a.is_read).length;

  const ALERT_TYPE_CONFIG: Record<string, { color: string; icon: React.ReactNode }> = {
    red_status: { color: 'text-destructive', icon: <AlertTriangle className="h-4 w-4" /> },
    seuil_depasse: { color: 'text-destructive', icon: <AlertTriangle className="h-4 w-4" /> },
    tendance_negative: { color: 'text-[hsl(var(--ansut-warning))]', icon: <AlertTriangle className="h-4 w-4" /> },
    echeance_proche: { color: 'text-[hsl(var(--ansut-warning))]', icon: <Clock className="h-4 w-4" /> },
    valeur_manquante: { color: 'text-muted-foreground', icon: <Clock className="h-4 w-4" /> },
    decision_status: { color: 'text-primary', icon: <MessageSquare className="h-4 w-4" /> },
  };

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="alertes_strategiques"
        moduleLabel="Alertes Stratégiques"
        moduleIcon={<Siren className="h-5 w-5 text-destructive" />}
        moduleSummary={unreadCount > 0 ? `${unreadCount} alerte${unreadCount > 1 ? 's' : ''} non lue${unreadCount > 1 ? 's' : ''}` : 'Toutes les alertes acquittées'}
      />

      {/* Filter tabs */}
      <div className="flex gap-2">
        {([
          { key: 'all' as const, label: 'Toutes' },
          { key: 'unread' as const, label: 'Non lues' },
          { key: 'read' as const, label: 'Acquittées' },
        ]).map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={filter === f.key ? 'default' : 'outline'}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="animate-pulse h-20" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-ansut-success" />
            <p className="text-lg font-medium">Aucune alerte</p>
            <p className="text-sm">Tous les indicateurs sont dans les seuils acceptables.</p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="max-h-[calc(100vh-220px)]">
          <div className="space-y-3 pr-2">
            {alerts.map((alert) => {
              const config = ALERT_TYPE_CONFIG[alert.alert_type] ?? {
                color: 'text-muted-foreground',
                icon: <AlertTriangle className="h-4 w-4" />,
              };

              return (
                <Card
                  key={alert.id}
                  className={`transition-all ${alert.is_read ? 'opacity-60' : 'border-l-4 border-l-destructive'}`}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 shrink-0 ${config.color}`}>{config.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="text-xs">
                            {alert.kpi_code}
                          </Badge>
                          <span className="text-sm font-medium text-foreground">{alert.kpi_label}</span>
                          {alert.is_read && (
                            <Badge variant="secondary" className="text-xs gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Acquittée
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{alert.message}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true, locale: fr })}
                        </p>

                        {/* Acknowledgement section */}
                        {!alert.is_read && (
                          <div className="mt-3 space-y-2">
                            {/* AI Advice button */}
                            {!aiAdvice[alert.id] && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1.5 text-xs border-[hsl(var(--suta-purple)/.3)] text-[hsl(var(--suta-purple))] hover:bg-[hsl(var(--suta-purple)/.1)]"
                                disabled={aiLoading[alert.id]}
                                onClick={() => handleAskSuta(alert)}
                              >
                                {aiLoading[alert.id] ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                                Demander conseil SUTA
                              </Button>
                            )}
                            {aiAdvice[alert.id] && (
                              <div className="rounded-lg border border-[hsl(var(--suta-purple)/.2)] bg-[hsl(var(--suta-purple)/.05)] p-3">
                                <p className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--suta-purple))] mb-1 flex items-center gap-1">
                                  <Sparkles className="h-3 w-3" />
                                  Conseil SUTA
                                </p>
                                <p className="text-xs text-foreground">{aiAdvice[alert.id]}</p>
                              </div>
                            )}
                            <div className="flex items-end gap-2">
                              <Textarea
                                placeholder="Note d'acquittement (optionnel)…"
                                value={ackNote[alert.id] ?? ''}
                                onChange={(e) => setAckNote((prev) => ({ ...prev, [alert.id]: e.target.value }))}
                                className="text-sm h-16 flex-1"
                              />
                              <Button
                                size="sm"
                                onClick={() => handleAcknowledge(alert.id)}
                                className="gap-1.5 shrink-0"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Acquitter
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
