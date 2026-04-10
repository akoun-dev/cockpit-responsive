import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Bell, AlertTriangle, CheckCircle, Info, Eye, Settings, CheckCheck, AlertCircle, ArrowUpRight, Send, MessageSquare, Mail, Phone, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type NotifFilter = 'all' | 'unread' | 'alerts' | 'approvals' | 'updates';

const TYPE_CONFIG: Record<string, { icon: React.ReactNode; color: string; label: string; dotColor: string }> = {
  seuil_depasse: { icon: <AlertCircle className="h-5 w-5" />, color: 'text-destructive', label: 'Alerte', dotColor: 'bg-destructive' },
  valeur_manquante: { icon: <AlertTriangle className="h-5 w-5" />, color: 'text-ansut-warning', label: 'Avertissement', dotColor: 'bg-ansut-warning' },
  echeance_proche: { icon: <Bell className="h-5 w-5" />, color: 'text-ansut-orange', label: 'Échéance', dotColor: 'bg-ansut-orange' },
  tendance_negative: { icon: <AlertCircle className="h-5 w-5" />, color: 'text-destructive', label: 'Tendance', dotColor: 'bg-destructive' },
  red_status: { icon: <AlertCircle className="h-5 w-5" />, color: 'text-destructive', label: 'Statut rouge', dotColor: 'bg-destructive' },
  decision_status: { icon: <CheckCircle className="h-5 w-5" />, color: 'text-primary', label: 'Décision', dotColor: 'bg-primary' },
  info: { icon: <Info className="h-5 w-5" />, color: 'text-primary', label: 'Info', dotColor: 'bg-primary' },
  update: { icon: <ArrowUpRight className="h-5 w-5" />, color: 'text-blue-500', label: 'Mise à jour', dotColor: 'bg-blue-500' },
};

export function NotificationsScreen() {
  const [filter, setFilter] = useState<NotifFilter>('all');
  const [sendOpen, setSendOpen] = useState(false);
  const [sendChannel, setSendChannel] = useState<'sms' | 'email' | 'telegram'>('sms');
  const [sendTo, setSendTo] = useState('');
  const [sendSubject, setSendSubject] = useState('');
  const [sendText, setSendText] = useState('');
  const { markAlertRead } = useAppStore();
  const queryClient = useQueryClient();

  const { data: dbAlerts = [], isLoading } = useQuery({
    queryKey: ['kpi-alerts-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kpi_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('kpi_alerts')
        .update({ is_read: true })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, id) => {
      markAlertRead(id);
      queryClient.invalidateQueries({ queryKey: ['kpi-alerts-all'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const unreadIds = dbAlerts.filter(a => !a.is_read).map(a => a.id);
      if (unreadIds.length === 0) return;
      const { error } = await supabase
        .from('kpi_alerts')
        .update({ is_read: true })
        .in('id', unreadIds);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kpi-alerts-all'] });
      toast.success('Toutes les notifications marquées comme lues');
    },
  });

  const sendNotifMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('ansut-notify', {
        body: {
          channel: sendChannel,
          to: sendTo,
          text: sendText,
          subject: sendChannel === 'email' ? sendSubject : undefined,
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success(`Notification ${sendChannel.toUpperCase()} envoyée à ${sendTo}`);
      setSendOpen(false);
      setSendTo('');
      setSendSubject('');
      setSendText('');
    },
    onError: (err: Error) => {
      toast.error(`Erreur d'envoi: ${err.message}`);
    },
  });

  const filtered = dbAlerts.filter((a) => {
    if (filter === 'unread') return !a.is_read;
    if (filter === 'alerts') return ['seuil_depasse', 'tendance_negative'].includes(a.alert_type);
    if (filter === 'approvals') return a.alert_type === 'echeance_proche';
    if (filter === 'updates') return ['valeur_manquante', 'info', 'update'].includes(a.alert_type);
    return true;
  });

  const unreadNotifs = filtered.filter(a => !a.is_read);
  const readNotifs = filtered.filter(a => a.is_read);
  const unreadCount = dbAlerts.filter((a) => !a.is_read).length;

  const filters: { key: NotifFilter; label: string; count?: number }[] = [
    { key: 'all', label: 'Tous' },
    { key: 'unread', label: 'Non lues', count: unreadCount },
    { key: 'alerts', label: 'Alertes' },
    { key: 'approvals', label: 'Approbations' },
    { key: 'updates', label: 'Mises à jour' },
  ];

  const renderNotifCard = (notif: typeof dbAlerts[0]) => {
    const config = TYPE_CONFIG[notif.alert_type] || TYPE_CONFIG.info;
    return (
      <Card
        key={notif.id}
        className={cn(
          'transition-all hover:shadow-md',
          !notif.is_read && 'border-l-4 border-l-primary bg-primary/[0.02]'
        )}
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className={cn('mt-0.5 shrink-0', config.color)}>
              {config.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <Badge variant="outline" className="text-xs font-medium">
                  {config.label}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {new Date(notif.created_at).toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                {!notif.is_read && (
                  <span className={cn('h-2 w-2 rounded-full', config.dotColor)} />
                )}
              </div>
              <p className="font-semibold text-sm text-foreground">
                {notif.kpi_label}
              </p>
              <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">
                {notif.message}
              </p>
              <div className="flex items-center gap-2 mt-3">
                {!notif.is_read && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => markReadMutation.mutate(notif.id)}
                  >
                    <Eye className="h-3 w-3 mr-1" />
                    Marquer comme lu
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="h-7 text-xs">
                  Voir détails
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="h-7 w-7 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
          <Badge variant="secondary" className="text-sm">
            {unreadCount} non lue{unreadCount !== 1 ? 's' : ''}
          </Badge>
        </div>
        <div className="flex gap-2">
          <Dialog open={sendOpen} onOpenChange={setSendOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <Send className="h-4 w-4" />
                Envoyer une notification
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Send className="h-5 w-5 text-primary" />
                  Envoyer une notification
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Canal</label>
                  <Select value={sendChannel} onValueChange={(v) => setSendChannel(v as 'sms' | 'email' | 'telegram')}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sms">
                        <span className="flex items-center gap-2"><Phone className="h-4 w-4" /> SMS</span>
                      </SelectItem>
                      <SelectItem value="email">
                        <span className="flex items-center gap-2"><Mail className="h-4 w-4" /> Email</span>
                      </SelectItem>
                      <SelectItem value="telegram">
                        <span className="flex items-center gap-2"><MessageSquare className="h-4 w-4" /> Telegram</span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">
                    {sendChannel === 'email' ? 'Adresse email' : sendChannel === 'sms' ? 'Numéro (225XXXXXXXXXX)' : 'ID Telegram'}
                  </label>
                  <Input
                    className="mt-1"
                    placeholder={sendChannel === 'email' ? 'exemple@ansut.ci' : sendChannel === 'sms' ? '2250XXXXXXXXX' : '2250XXXXXXXXX'}
                    value={sendTo}
                    onChange={(e) => setSendTo(e.target.value)}
                  />
                </div>
                {sendChannel === 'email' && (
                  <div>
                    <label className="text-sm font-medium text-foreground">Objet</label>
                    <Input
                      className="mt-1"
                      placeholder="Objet du message"
                      value={sendSubject}
                      onChange={(e) => setSendSubject(e.target.value)}
                    />
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-foreground">Message</label>
                  <Textarea
                    className="mt-1"
                    placeholder="Contenu de la notification..."
                    rows={4}
                    value={sendText}
                    onChange={(e) => setSendText(e.target.value)}
                  />
                </div>
                <Button
                  className="w-full gap-2"
                  onClick={() => sendNotifMutation.mutate()}
                  disabled={!sendTo || !sendText || sendNotifMutation.isPending}
                >
                  {sendNotifMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Envoyer via {sendChannel.toUpperCase()}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Button
            size="sm"
            variant="outline"
            onClick={() => markAllReadMutation.mutate()}
            disabled={unreadCount === 0}
          >
            <CheckCheck className="h-4 w-4 mr-1" />
            Marquer tout comme lu
          </Button>
          <Button size="icon" variant="ghost" className="h-9 w-9">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3">
          <div className="flex gap-2 flex-wrap">
            {filters.map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={filter === f.key ? 'default' : 'outline'}
                onClick={() => setFilter(f.key)}
                className="gap-1.5"
              >
                {f.label}
                {f.count !== undefined && f.count > 0 && (
                  <Badge variant={filter === f.key ? 'secondary' : 'destructive'} className="text-xs px-1.5 py-0 ml-0.5">
                    {f.count}
                  </Badge>
                )}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Unread section */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4 h-24" />
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Bell className="h-16 w-16 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium">Aucune notification</p>
            <p className="text-sm mt-1">Vous êtes à jour !</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {unreadNotifs.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Notifications non lues ({unreadNotifs.length})
              </h2>
              <div className="space-y-3">
                {unreadNotifs.map(renderNotifCard)}
              </div>
            </div>
          )}

          {readNotifs.length > 0 && (
            <div>
              {unreadNotifs.length > 0 && <Separator className="my-6" />}
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Notifications lues ({readNotifs.length > 10 ? `Dernières 10` : readNotifs.length})
              </h2>
              <div className="space-y-3">
                {readNotifs.slice(0, 10).map(renderNotifCard)}
              </div>
              {readNotifs.length > 10 && (
                <Button variant="ghost" className="w-full mt-3 text-sm">
                  Voir toutes les notifications
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
