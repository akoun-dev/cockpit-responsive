import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Clock, Send, Ban, DollarSign, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { differenceInDays } from 'date-fns';

const STEP_LABELS: Record<string, string> = {
  EB: 'Expression de Besoin',
  REC_DJMG: 'Réception DJMG',
  REC_SAPM: 'Réception SAPM',
  AFF: 'Affectation Acheteur',
  DA: "Demande d'Achat",
  BC: 'Bon de Commande',
  LIVR: 'Livraison',
  SF: 'Saisie Facture',
  PAY: 'Paiement',
};

function formatAmount(v: number | null) {
  if (!v) return '—';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(v);
}

function getBlockedDays(pipeline: any): number {
  const stepDates = pipeline.step_dates as Record<string, string> | null;
  const currentStep = pipeline.current_step;
  let refDate: string | null = null;

  if (stepDates && currentStep && stepDates[currentStep]) {
    refDate = stepDates[currentStep];
  }
  if (!refDate) {
    refDate = pipeline.updated_at;
  }
  if (!refDate) return 0;
  return differenceInDays(new Date(), new Date(refDate));
}

function BlockedDuration({ days }: { days: number }) {
  const severity = days > 10 ? 'critical' : days >= 5 ? 'warning' : 'neutral';
  return (
    <span className={cn(
      'inline-flex items-center gap-1 font-mono text-sm font-semibold',
      severity === 'critical' && 'text-destructive',
      severity === 'warning' && 'text-orange-500',
      severity === 'neutral' && 'text-muted-foreground',
    )}>
      {severity === 'critical' && <span className="h-2 w-2 rounded-full bg-destructive animate-pulse" />}
      {severity === 'warning' && <span className="h-2 w-2 rounded-full bg-orange-500" />}
      {days} j
    </span>
  );
}

interface RelanceDialogProps {
  open: boolean;
  onClose: () => void;
  pipeline: any;
  blockedDays: number;
  employeeContact: { phone?: string; email?: string } | null;
}

function RelanceDialog({ open, onClose, pipeline, blockedDays, employeeContact }: RelanceDialogProps) {
  const [channel, setChannel] = useState<string>('sms');
  const [sending, setSending] = useState(false);

  const defaultMessage = `[ANSUT P2P] Relance: Le dossier ${pipeline?.reference ?? ''} (${pipeline?.supplier_name ?? ''}) est bloqué à l'étape "${STEP_LABELS[pipeline?.current_step] ?? pipeline?.current_step ?? ''}" depuis ${blockedDays} jours. Montant: ${formatAmount(pipeline?.amount)}. Merci de traiter en urgence.`;
  const [message, setMessage] = useState(defaultMessage);

  // Reset message when pipeline changes
  useMemo(() => {
    setMessage(defaultMessage);
  }, [pipeline?.id]);

  const recipient = useMemo(() => {
    if (channel === 'sms') return employeeContact?.phone ?? '';
    if (channel === 'email') return employeeContact?.email ?? '';
    return '';
  }, [channel, employeeContact]);

  const handleSend = async () => {
    if (!recipient) {
      toast.error('Aucun contact trouvé pour cet acheteur');
      return;
    }
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('ansut-notify', {
        body: {
          channel,
          to: recipient,
          text: message,
          subject: channel === 'email' ? `Relance P2P — ${pipeline.reference}` : undefined,
        },
      });
      if (error) throw error;

      // Log escalation
      await supabase.from('p2p_escalations').insert({
        pipeline_id: pipeline.id,
        level: 'N1',
        message: `Relance ${channel.toUpperCase()} envoyée à ${pipeline.acheteur ?? 'N/A'}: ${message.substring(0, 200)}`,
        status: 'active',
      });

      toast.success(`Relance ${channel.toUpperCase()} envoyée à ${pipeline.acheteur ?? recipient}`);
      onClose();
    } catch (e: any) {
      toast.error(`Erreur d'envoi: ${e.message ?? 'Échec'}`);
    } finally {
      setSending(false);
    }
  };

  if (!pipeline) return null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-4 w-4 text-primary" />
            Relancer — {pipeline.reference}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/30 p-3 space-y-1 text-sm">
            <p><span className="text-muted-foreground">Fournisseur:</span> {pipeline.supplier_name}</p>
            <p><span className="text-muted-foreground">Étape bloquée:</span> {STEP_LABELS[pipeline.current_step] ?? pipeline.current_step}</p>
            <p><span className="text-muted-foreground">Bloqué depuis:</span> <span className="font-semibold text-destructive">{blockedDays} jours</span></p>
            <p><span className="text-muted-foreground">Acheteur:</span> {pipeline.acheteur ?? '—'}</p>
          </div>

          <div className="space-y-2">
            <Label>Canal d'envoi</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="telegram">Telegram</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Destinataire</Label>
            <p className="text-sm font-mono bg-muted rounded px-2 py-1">
              {recipient || <span className="text-muted-foreground italic">Contact non trouvé</span>}
            </p>
          </div>

          <div className="space-y-2">
            <Label>Message</Label>
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={sending}>Annuler</Button>
          <Button onClick={handleSend} disabled={sending || !recipient}>
            <Send className="h-4 w-4 mr-1" />
            {sending ? 'Envoi…' : 'Envoyer la relance'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DossiersBloques({ pipelines }: { pipelines: any[] }) {
  const [relancePipeline, setRelancePipeline] = useState<any>(null);

  // Find blocked dossiers: status === 'delayed' OR stalled > 5 days
  const blockedPipelines = useMemo(() => {
    return pipelines
      .map(p => ({ ...p, _blockedDays: getBlockedDays(p) }))
      .filter(p => p.status === 'delayed' || p._blockedDays >= 5)
      .filter(p => p.status !== 'completed' && p.status !== 'cancelled')
      .sort((a, b) => b._blockedDays - a._blockedDays);
  }, [pipelines]);

  // Lookup employee contacts for acheteur names
  const acheteurNames = useMemo(() => {
    return [...new Set(blockedPipelines.map(p => p.acheteur).filter(Boolean))];
  }, [blockedPipelines]);

  const { data: employees = [] } = useQuery({
    queryKey: ['employees-contacts', acheteurNames],
    queryFn: async () => {
      if (acheteurNames.length === 0) return [];
      // Try matching by name - use ilike for fuzzy match
      const results: any[] = [];
      for (const name of acheteurNames) {
        const { data } = await supabase
          .from('employees')
          .select('full_name, phone, email')
          .ilike('full_name', `%${name}%`)
          .limit(1);
        if (data && data.length > 0) results.push({ name, ...data[0] });
      }
      return results;
    },
    enabled: acheteurNames.length > 0,
  });

  const getEmployeeContact = (acheteur: string | null) => {
    if (!acheteur) return null;
    const found = employees.find((e: any) => e.name === acheteur);
    return found ? { phone: found.phone, email: found.email } : null;
  };

  // Summary KPIs
  const summary = useMemo(() => {
    const totalAmount = blockedPipelines.reduce((s, p) => s + (p.amount ?? 0), 0);
    const avgDays = blockedPipelines.length > 0
      ? Math.round(blockedPipelines.reduce((s, p) => s + p._blockedDays, 0) / blockedPipelines.length)
      : 0;

    // Most blocked buyer
    const buyerCounts: Record<string, number> = {};
    blockedPipelines.forEach(p => {
      if (p.acheteur) buyerCounts[p.acheteur] = (buyerCounts[p.acheteur] ?? 0) + 1;
    });
    const topBuyer = Object.entries(buyerCounts).sort((a, b) => b[1] - a[1])[0];

    // Most blocked step
    const stepCounts: Record<string, number> = {};
    blockedPipelines.forEach(p => {
      if (p.current_step) stepCounts[p.current_step] = (stepCounts[p.current_step] ?? 0) + 1;
    });
    const topStep = Object.entries(stepCounts).sort((a, b) => b[1] - a[1])[0];

    return { total: blockedPipelines.length, totalAmount, avgDays, topBuyer, topStep };
  }, [blockedPipelines]);

  return (
    <div className="space-y-6">
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-l-4 border-l-destructive">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive/15">
                <Ban className="h-4 w-4 text-destructive" />
              </div>
            </div>
            <p className="text-3xl font-bold text-destructive">{summary.total}</p>
            <p className="text-xs text-muted-foreground">Dossiers bloqués</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500/15">
                <DollarSign className="h-4 w-4 text-orange-500" />
              </div>
            </div>
            <p className="text-3xl font-bold text-foreground">{formatAmount(summary.totalAmount)}</p>
            <p className="text-xs text-muted-foreground">Montant immobilisé</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15">
                <Clock className="h-4 w-4 text-primary" />
              </div>
            </div>
            <p className="text-3xl font-bold text-foreground">{summary.avgDays} <span className="text-base font-normal text-muted-foreground">jours</span></p>
            <p className="text-xs text-muted-foreground">Durée moyenne de blocage</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15">
                <User className="h-4 w-4 text-primary" />
              </div>
            </div>
            <p className="text-lg font-bold text-foreground truncate">{summary.topBuyer ? summary.topBuyer[0] : '—'}</p>
            <p className="text-xs text-muted-foreground">
              {summary.topBuyer ? `${summary.topBuyer[1]} dossier${summary.topBuyer[1] > 1 ? 's' : ''} bloqué${summary.topBuyer[1] > 1 ? 's' : ''}` : 'Aucun blocage'}
            </p>
            {summary.topStep && (
              <p className="text-xs text-muted-foreground mt-1">
                Étape critique: <Badge variant="outline" className="text-xs ml-1">{STEP_LABELS[summary.topStep[0]] ?? summary.topStep[0]}</Badge>
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            Dossiers bloqués — Identification et relance
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Réf DA</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Étape bloquée</TableHead>
                  <TableHead>Acheteur / Responsable</TableHead>
                  <TableHead className="text-right">Bloqué depuis</TableHead>
                  <TableHead className="text-right">Montant immobilisé</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {blockedPipelines.map(p => (
                  <TableRow key={p.id} className={cn(p._blockedDays > 10 && 'bg-destructive/5')}>
                    <TableCell className="font-mono text-xs font-medium">{p.reference}</TableCell>
                    <TableCell className="text-xs max-w-[180px] truncate">{p.supplier_name}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-xs',
                          p._blockedDays > 10 && 'border-destructive/40 text-destructive',
                          p._blockedDays >= 5 && p._blockedDays <= 10 && 'border-orange-500/40 text-orange-600',
                        )}
                      >
                        {STEP_LABELS[p.current_step] ?? p.current_step ?? '—'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm font-medium">{p.acheteur ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <BlockedDuration days={p._blockedDays} />
                    </TableCell>
                    <TableCell className="text-right text-xs font-mono">{formatAmount(p.amount)}</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant={p._blockedDays > 10 ? 'destructive' : 'outline'}
                        className="h-7 text-xs gap-1"
                        onClick={() => setRelancePipeline(p)}
                      >
                        <Send className="h-3 w-3" />
                        Relancer
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {blockedPipelines.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      ✅ Aucun dossier bloqué — Tous les processus sont dans les délais
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Relance Dialog */}
      <RelanceDialog
        open={!!relancePipeline}
        onClose={() => setRelancePipeline(null)}
        pipeline={relancePipeline}
        blockedDays={relancePipeline?._blockedDays ?? 0}
        employeeContact={getEmployeeContact(relancePipeline?.acheteur)}
      />
    </div>
  );
}
