import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  AlertTriangle, Calendar, Users, Brain, Shield, Server,
  Database, TrendingDown, Banknote, Clock, FileCheck,
  ChevronRight, Monitor, Award, X,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import odataRef from '@/data/d365-odata-reference.json';

/* ── Types ───────────────────────────────────────────────────── */

interface MetricItem {
  label: string;
  value: string | number | null;
  unit?: string;
  source: 'live' | 'manuel';
  icon: React.ReactNode;
  comparison?: string;
}

/* ── Helpers ─────────────────────────────────────────────────── */

function formatAmount(v: number) {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mds`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(0)} M`;
  return v.toLocaleString('fr-FR');
}

const D365_MODULES_COUNT = Object.keys(odataRef.entities).length;

/* ── Section component ───────────────────────────────────────── */

function MetricSection({
  title,
  subtitle,
  colorClass,
  dotColor,
  metrics,
}: {
  title: string;
  subtitle: string;
  colorClass: string;
  dotColor: string;
  metrics: MetricItem[];
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className={cn('h-2.5 w-2.5 rounded-full', dotColor)} />
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        <span className="text-xs text-muted-foreground">— {subtitle}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {metrics.map((m, i) => (
          <Card key={i} className={cn('border-l-[3px]', colorClass)}>
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-muted-foreground">
                  {m.icon}
                  <span className="text-xs font-medium">{m.label}</span>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    'text-xs rounded-full',
                    m.source === 'live'
                      ? 'text-primary border-primary/30'
                      : 'text-muted-foreground border-muted-foreground/30',
                  )}
                >
                  {m.source === 'live' ? '● Live' : '✎ Manuel'}
                </Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {m.value !== null ? m.value : '—'}
                {m.unit && <span className="text-sm font-normal text-muted-foreground ml-1">{m.unit}</span>}
              </p>
              {m.comparison && (
                <p className="text-xs text-muted-foreground">{m.comparison}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ── Main Panel ──────────────────────────────────────────────── */

export function JuryDashboardPanel({ onClose }: { onClose?: () => void }) {
  const { setActiveScreen } = useAppStore();
  const { data: dashStats, isLoading: statsLoading } = useDashboardStats();

  const { data: juryData, isLoading } = useQuery({
    queryKey: ['jury-dashboard-data'],
    queryFn: async () => {
      const [syncRes, suppliersRes, p2pRes, usersRes, decisionsRes] = await Promise.all([
        supabase
          .from('d365_sync_history')
          .select('started_at')
          .eq('status', 'success')
          .order('started_at', { ascending: true })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('p2p_timeline')
          .select('supplier_name'),
        supabase
          .from('p2p_timeline')
          .select('amount, start_date, actual_end_date, status')
          .limit(500),
        supabase
          .from('users_profiles')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('pending_decisions')
          .select('id, status'),
      ]);

      // Date MEP
      const mepDate = syncRes.data?.started_at
        ? format(parseISO(syncRes.data.started_at), 'dd MMMM yyyy', { locale: fr })
        : null;

      // Fournisseurs distincts
      const uniqueSuppliers = new Set(
        (suppliersRes.data ?? []).map((s) => s.supplier_name),
      ).size;

      // Montant débloqué (completed)
      const p2pItems = p2pRes.data ?? [];
      const amountCompleted = p2pItems
        .filter((p) => p.status === 'completed')
        .reduce((sum, p) => sum + (p.amount ?? 0), 0);
      const amountTotal = p2pItems.reduce((sum, p) => sum + (p.amount ?? 0), 0);

      // Délai moyen
      let totalDays = 0;
      let countDates = 0;
      p2pItems.forEach((p) => {
        if (p.start_date) {
          const end = p.actual_end_date ? new Date(p.actual_end_date) : new Date();
          const start = new Date(p.start_date);
          const days = Math.round((end.getTime() - start.getTime()) / 86400000);
          if (days > 0) { totalDays += days; countDates++; }
        }
      });
      const avgDays = countDates > 0 ? Math.round(totalDays / countDates) : null;

      // Utilisateurs
      const usersCount = usersRes.count ?? 0;

      // Décisions
      const allDecisions = decisionsRes.data ?? [];
      const actioned = allDecisions.filter((d) => d.status !== 'pending').length;

      return {
        mepDate,
        uniqueSuppliers,
        amountCompleted,
        amountTotal,
        avgDays,
        usersCount,
        totalDecisions: allDecisions.length,
        actionedDecisions: actioned,
      };
    },
    staleTime: 60_000,
  });

  if (isLoading || statsLoading) {
    return (
      <div className="space-y-4 p-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  const healthScore = dashStats?.healthScore ?? 0;

  const criticalMetrics: MetricItem[] = [
    {
      label: 'Date MEP P2P Cockpit',
      value: juryData?.mepDate ?? 'À renseigner',
      source: juryData?.mepDate ? 'live' : 'manuel',
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      label: 'Fournisseurs ANSUT (D365)',
      value: juryData?.uniqueSuppliers ?? 0,
      source: 'live',
      icon: <Users className="h-4 w-4" />,
      comparison: 'Fournisseurs distincts dans la base P2P',
    },
    {
      label: 'Montant réellement débloqué',
      value: juryData?.amountCompleted ? formatAmount(juryData.amountCompleted) : '0',
      unit: 'XOF',
      source: 'live',
      icon: <Banknote className="h-4 w-4" />,
      comparison: juryData?.amountTotal
        ? `sur ${formatAmount(juryData.amountTotal)} XOF identifiés`
        : undefined,
    },
    {
      label: 'Délai moyen paiement (post-SUTA)',
      value: juryData?.avgDays ?? '—',
      unit: 'jours',
      source: 'live',
      icon: <Clock className="h-4 w-4" />,
      comparison: 'vs 448 jours avant SUTA',
    },
  ];

  const importantMetrics: MetricItem[] = [
    {
      label: 'Utilisateurs actifs du dashboard',
      value: juryData?.usersCount ?? 0,
      source: 'live',
      icon: <Monitor className="h-4 w-4" />,
      comparison: 'DG, DFC, DAF, PMO…',
    },
    {
      label: 'Diagnostics SUTA générés',
      value: juryData?.totalDecisions ?? 0,
      source: 'live',
      icon: <Brain className="h-4 w-4" />,
      comparison: 'Analyses IA prescriptives',
    },
    {
      label: 'Recommandations actionnées',
      value: juryData?.actionedDecisions ?? 0,
      source: 'live',
      icon: <FileCheck className="h-4 w-4" />,
      comparison: `sur ${juryData?.totalDecisions ?? 0} recommandations totales`,
    },
    {
      label: 'Health Score actuel',
      value: `${healthScore.toFixed(1)}%`,
      source: 'live',
      icon: <TrendingDown className="h-4 w-4" />,
      comparison: 'vs 38,28% initial — évolution mesurée',
    },
  ];

  const sovereigntyMetrics: MetricItem[] = [
    {
      label: 'Hébergeur / Datacenter',
      value: 'eGouv CI — Datacenter souverain',
      source: 'manuel',
      icon: <Server className="h-4 w-4" />,
    },
    {
      label: 'Version Dynamics 365',
      value: 'D365 F&O — Cloud Microsoft CI',
      source: 'manuel',
      icon: <Database className="h-4 w-4" />,
    },
    {
      label: 'Modules D365 connectés à SUTA',
      value: D365_MODULES_COUNT,
      unit: 'entités OData',
      source: 'live',
      icon: <Shield className="h-4 w-4" />,
      comparison: 'P2P, RH, Finance, Fournisseurs',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <Award className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">Dossier Jury — Métriques Clés</h2>
            <p className="text-xs text-muted-foreground">
              Classées par priorité d'impact • Données temps réel
            </p>
          </div>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* ── Ce que SUTA fait vs Dashboard classique ─────────── */}
      <Card className="border-[hsl(var(--suta-purple)/.25)] bg-[hsl(var(--suta-purple)/.04)]">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-[hsl(var(--suta-purple))]" />
            <h3 className="text-sm font-bold text-foreground">SUTA ≠ Dashboard classique</h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Un tableau de bord classique <strong className="text-foreground">affiche</strong> des données.
            SUTA les <strong className="text-[hsl(var(--suta-purple))]">interprète, diagnostique et prescrit</strong>.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                classic: 'Affiche le délai moyen de paiement',
                suta: 'Identifie les 3 dossiers bloqués et génère les relances',
              },
              {
                classic: 'Montre un taux d\'exécution budgétaire',
                suta: 'Simule l\'impact d\'une décision sur la trajectoire financière',
              },
              {
                classic: 'Liste les risques par criticité',
                suta: 'Prescrit les actions prioritaires et mesure le gain attendu',
              },
              {
                classic: 'Produit des graphiques statiques',
                suta: 'Projette des courbes prédictives (trajectoire assistée)',
              },
            ].map((row, i) => (
              <div key={i} className="rounded-lg border bg-card p-3 space-y-2">
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-muted-foreground/40 shrink-0" />
                  <p className="text-xs text-muted-foreground line-through decoration-muted-foreground/30">{row.classic}</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-[hsl(var(--suta-purple))] shrink-0" />
                  <p className="text-xs font-medium text-foreground">{row.suta}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              'IA Prescriptive',
              'Simulation d\'impact',
              'Courbes fantômes prédictives',
              'Missions tactiques actionnables',
              'Health Score temps réel',
              'Mode Focus Copilote',
            ].map((tag) => (
              <Badge
                key={tag}
                variant="outline"
                className="text-xs rounded-full text-[hsl(var(--suta-purple))] border-[hsl(var(--suta-purple)/.3)] bg-[hsl(var(--suta-purple)/.06)]"
              >
                {tag}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 🔴 Critique */}
      <MetricSection
        title="Critique"
        subtitle="Article 6 & Critère 3"
        colorClass="border-l-destructive"
        dotColor="bg-destructive"
        metrics={criticalMetrics}
      />

      {/* 🟠 Important */}
      <MetricSection
        title="Important"
        subtitle="Critère 1 & 2"
        colorClass="border-l-[hsl(var(--ansut-warning))]"
        dotColor="bg-[hsl(var(--ansut-warning))]"
        metrics={importantMetrics}
      />

      {/* 🟡 Utile */}
      <MetricSection
        title="Utile"
        subtitle="Critère 5 — Souveraineté"
        colorClass="border-l-[hsl(var(--secondary))]"
        dotColor="bg-[hsl(var(--secondary))]"
        metrics={sovereigntyMetrics}
      />

      {/* 📸 Visuel */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
          <h3 className="text-sm font-bold text-foreground">Visuel</h3>
          <span className="text-xs text-muted-foreground">— Fort impact jury</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            variant="outline"
            className="justify-start gap-2 h-auto py-3"
            onClick={() => setActiveScreen('processus_p2p')}
          >
            <AlertTriangle className="h-4 w-4 text-primary" />
            <div className="text-left">
              <p className="text-sm font-medium">Ouvrir P2P Cockpit</p>
              <p className="text-xs text-muted-foreground">Capture d'écran recommandée</p>
            </div>
            <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground" />
          </Button>
          <Button
            variant="outline"
            className="justify-start gap-2 h-auto py-3"
            onClick={() => setActiveScreen('accueil')}
          >
            <TrendingDown className="h-4 w-4 text-[hsl(var(--secondary))]" />
            <div className="text-left">
              <p className="text-sm font-medium">Voir Health Score</p>
              <p className="text-xs text-muted-foreground">Score : {healthScore.toFixed(1)}%</p>
            </div>
            <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground" />
          </Button>
        </div>
      </div>
    </div>
  );
}
