import { useEffect, useState, useMemo } from 'react';
import { AlertTriangle, Clock, TrendingDown, X, Info, Bell, ChevronRight } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import type { AlertType, ScreenId } from '@/types';

/* ── Screen label map ─────────────────────────────────── */
const SCREEN_LABELS: Record<string, { short: string; color: string }> = {
  finance: { short: 'FIN', color: 'bg-[hsl(var(--ansut-blue))]' },
  gouvernance: { short: 'GOV', color: 'bg-[hsl(var(--suta-purple))]' },
  rh: { short: 'RH', color: 'bg-[hsl(var(--ansut-orange))]' },
  risque: { short: 'RSQ', color: 'bg-destructive' },
  operationnel: { short: 'OPS', color: 'bg-[hsl(var(--signal-stable))]' },
  pta: { short: 'PTA', color: 'bg-[hsl(var(--ansut-success))]' },
  projets: { short: 'PRJ', color: 'bg-[hsl(var(--ansut-blue))]' },
  processus_p2p: { short: 'P2P', color: 'bg-[hsl(var(--ansut-warning))]' },
  accueil: { short: 'ACC', color: 'bg-muted-foreground' },
  plan_strategique: { short: 'STR', color: 'bg-[hsl(var(--suta-purple))]' },
  cartographie: { short: 'GEO', color: 'bg-[hsl(var(--signal-stable))]' },
  reseau: { short: 'NET', color: 'bg-[hsl(var(--ansut-blue))]' },
};

const CRITICAL_TYPES: AlertType[] = ['seuil_depasse', 'tendance_negative', 'red_status'];
const ALERT_TYPES: AlertType[] = ['echeance_proche', 'decision_status'];
const INFO_TYPES: AlertType[] = ['valeur_manquante'];

interface CriticalKpi {
  id: string;
  kpi_code: string;
  kpi_label: string;
  value_num: number | null;
  target_num: number | null;
  unit: string;
  screen: string;
}

type Severity = 'critical' | 'warning' | 'info';

const SEVERITY_STYLES: Record<Severity, { dot: string; glow: string; border: string }> = {
  critical: { dot: 'bg-destructive', glow: '', border: 'border-l-destructive' },
  warning: { dot: 'bg-amber-500', glow: '', border: 'border-l-amber-500' },
  info: { dot: 'bg-[hsl(var(--signal-stable))]', glow: '', border: 'border-l-[hsl(var(--signal-stable))]' },
};

function ScreenBadge({ screen }: { screen: string }) {
  const info = SCREEN_LABELS[screen] ?? { short: screen.slice(0, 3).toUpperCase(), color: 'bg-muted-foreground' };
  return (
    <span className={cn('inline-flex items-center justify-center rounded px-1.5 py-0.5 text-xs font-bold uppercase tracking-wider text-primary-foreground shrink-0', info.color)}>
      {info.short}
    </span>
  );
}

/* ── Component ────────────────────────────────────────── */
export function NotificationCenter() {
  const { alerts, markAlertRead, filters, setActiveScreen, setSelectedKpiCode } = useAppStore();
  const [criticalKpis, setCriticalKpis] = useState<CriticalKpi[]>([]);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    const year = filters.year ?? new Date().getFullYear();
    supabase
      .from('kpi_values')
      .select('id, kpi_code, kpi_label, value_num, target_num, unit, screen')
      .eq('period_year', year)
      .eq('status', 'red')
      .limit(8)
      .then(({ data }) => { if (data) setCriticalKpis(data as CriticalKpi[]); });
  }, [filters.year]);

  const unreadAlerts = useMemo(() => alerts.filter((a) => !a.isRead), [alerts]);
  const criticalAlerts = useMemo(() => unreadAlerts.filter((a) => CRITICAL_TYPES.includes(a.alertType)), [unreadAlerts]);
  const warningAlerts = useMemo(() => unreadAlerts.filter((a) => ALERT_TYPES.includes(a.alertType)), [unreadAlerts]);
  const infoAlerts = useMemo(() => unreadAlerts.filter((a) => INFO_TYPES.includes(a.alertType)), [unreadAlerts]);

  const criticalCount = criticalAlerts.length + criticalKpis.length;
  const warningCount = warningAlerts.length;
  const infoCount = infoAlerts.length;
  const totalCount = criticalCount + warningCount + infoCount;

  if (totalCount === 0) return null;

  /* ── Banner: compact, dismissable, non-aggressive ── */
  return (
    <>
      {!bannerDismissed && (
        <div className="px-3 pt-1.5 md:px-4 lg:px-6">
          <div className="flex items-center gap-2 rounded-lg bg-muted/40 border border-border/30 px-3 h-8">
            <Bell className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <button
              onClick={() => setSheetOpen(true)}
              className="flex-1 text-left text-xs text-muted-foreground hover:text-foreground transition-colors truncate"
            >
              <span className="font-medium text-foreground">{totalCount}</span> notification{totalCount > 1 ? 's' : ''}
              {criticalCount > 0 && (
                <span className="text-destructive font-medium"> dont {criticalCount} critique{criticalCount > 1 ? 's' : ''}</span>
              )}
              <ChevronRight className="inline h-3 w-3 ml-1" />
            </button>
            <button
              onClick={() => setBannerDismissed(true)}
              className="shrink-0 rounded p-0.5 hover:bg-muted transition-colors"
              aria-label="Masquer la bannière"
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </div>
        </div>
      )}

      {/* Sheet drawer for full notification list */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-[380px] sm:w-[420px] p-0 bg-background/95 backdrop-blur-xl border-l border-border/30">
          <SheetTitle className="px-5 pt-5 pb-3 text-sm font-bold text-foreground flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            Centre de Notifications
            <span className="ml-auto text-xs font-normal text-muted-foreground">{totalCount} actives</span>
          </SheetTitle>

          <div className="overflow-y-auto max-h-[calc(100vh-80px)] px-4 pb-6 space-y-2 scrollbar-thin">
            {/* Critical section */}
            {(criticalAlerts.length > 0 || criticalKpis.length > 0) && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-destructive px-1 pt-2">Critiques</p>
                {criticalAlerts.map((alert) => (
                  <NotifPill key={alert.id} severity="critical" code={alert.kpiCode} label={alert.message} onDismiss={() => markAlertRead(alert.id)} />
                ))}
                {criticalKpis.map((kpi) => (
                  <button
                    key={kpi.id}
                    onClick={() => { setActiveScreen(kpi.screen as ScreenId); setSelectedKpiCode(kpi.kpi_code); setSheetOpen(false); }}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg border-l-2 px-3 py-2.5 text-xs transition-all duration-150',
                      'bg-card/60 border border-border/20 hover:bg-card/80',
                      SEVERITY_STYLES.critical.border,
                    )}
                  >
                    <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', SEVERITY_STYLES.critical.dot)} />
                    <ScreenBadge screen={kpi.screen} />
                    <span className="font-mono text-xs text-muted-foreground">{kpi.kpi_code}</span>
                    <span className="font-medium text-foreground truncate flex-1 text-left">{kpi.kpi_label}</span>
                    <span className="font-bold text-destructive shrink-0">
                      {kpi.value_num !== null ? kpi.value_num.toLocaleString('fr-FR') : '—'}
                      {kpi.unit ? ` ${kpi.unit}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Warning section */}
            {warningAlerts.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-600 px-1 pt-2">Alertes</p>
                {warningAlerts.map((alert) => (
                  <NotifPill key={alert.id} severity="warning" code={alert.kpiCode} label={alert.message} onDismiss={() => markAlertRead(alert.id)} />
                ))}
              </div>
            )}

            {/* Info section */}
            {infoAlerts.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--signal-stable))] px-1 pt-2">Informations</p>
                {infoAlerts.map((alert) => (
                  <NotifPill key={alert.id} severity="info" code={alert.kpiCode} label={alert.message} onDismiss={() => markAlertRead(alert.id)} />
                ))}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

/* ── Pill sub-component ───────────────────────────────── */
function NotifPill({ severity, code, label, onDismiss }: { severity: Severity; code: string; label: string; onDismiss: () => void }) {
  const styles = SEVERITY_STYLES[severity];
  return (
    <div className={cn(
      'group/pill relative flex items-center gap-2 rounded-lg border-l-2 px-3 py-2.5 text-xs transition-all duration-150',
      'bg-card/60 border border-border/20 hover:bg-card/80',
      styles.border,
    )}>
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', styles.dot)} />
      {code && <span className="font-mono text-xs text-muted-foreground">{code}</span>}
      <span className="truncate text-foreground flex-1">{label}</span>
      <button
        onClick={(e) => { e.stopPropagation(); onDismiss(); }}
        className="shrink-0 rounded-full p-0.5 opacity-0 group-hover/pill:opacity-100 hover:bg-muted/50 transition-all"
      >
        <X className="h-3 w-3 text-muted-foreground" />
      </button>
    </div>
  );
}
