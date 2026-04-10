import { useEffect, useState } from 'react';
import { AlertTriangle, Clock, TrendingDown, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import type { AlertType, ScreenId } from '@/types';

const ALERT_ICONS: Record<AlertType, React.ComponentType<{ className?: string }>> = {
  seuil_depasse: AlertTriangle,
  valeur_manquante: Clock,
  echeance_proche: Clock,
  tendance_negative: TrendingDown,
  red_status: AlertTriangle,
  decision_status: Clock,
};

interface CriticalKpi {
  id: string;
  kpi_code: string;
  kpi_label: string;
  value_num: number | null;
  target_num: number | null;
  unit: string;
  screen: string;
}

export function AlertBanner() {
  const { alerts, unreadCount, markAlertRead, filters, setActiveScreen, setSelectedKpiCode } = useAppStore();
  const [criticalKpis, setCriticalKpis] = useState<CriticalKpi[]>([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const year = filters.year ?? new Date().getFullYear();
    supabase
      .from('kpi_values')
      .select('id, kpi_code, kpi_label, value_num, target_num, unit, screen')
      .eq('period_year', year)
      .eq('status', 'red')
      .limit(5)
      .then(({ data }) => {
        if (data) setCriticalKpis(data as CriticalKpi[]);
      });
  }, [filters.year]);

  const unreadAlerts = alerts.filter((a) => !a.isRead).slice(0, 5);
  const totalItems = unreadAlerts.length + (dismissed ? 0 : criticalKpis.length);

  if (totalItems === 0) return null;

  return (
    <div className="px-3 pt-2 md:px-4 lg:px-6">
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 overflow-x-auto scrollbar-thin">
        {/* Counter badge */}
        <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-destructive/20">
          <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
          <span className="text-xs font-bold text-destructive whitespace-nowrap">
            {totalItems} alerte{totalItems > 1 ? 's' : ''}
          </span>
        </div>

        {/* Scrollable alert items */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {/* Unread alerts */}
          {unreadAlerts.map((alert) => {
            const Icon = ALERT_ICONS[alert.alertType];
            const isCritical = ['seuil_depasse', 'tendance_negative', 'red_status'].includes(alert.alertType);
            return (
              <div
                key={alert.id}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs whitespace-nowrap shrink-0 transition-colors',
                  isCritical
                    ? 'bg-destructive/10 text-destructive'
                    : 'bg-[hsl(var(--ansut-orange-light))] text-[hsl(var(--ansut-warning))]',
                )}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="max-w-[200px] truncate">{alert.message}</span>
                <button
                  onClick={() => markAlertRead(alert.id)}
                  className="shrink-0 rounded p-0.5 hover:bg-foreground/10"
                  title="Marquer comme lu"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          {/* Critical KPIs inline */}
          {!dismissed && criticalKpis.map((kpi) => (
            <button
              key={kpi.id}
              onClick={() => {
                setActiveScreen(kpi.screen as ScreenId);
                setSelectedKpiCode(kpi.kpi_code);
              }}
              className="flex items-center gap-1.5 rounded-md border border-destructive/20 bg-card px-2.5 py-1 text-xs whitespace-nowrap shrink-0 transition-colors hover:bg-destructive/10"
            >
              <div className="h-1.5 w-1.5 rounded-full bg-destructive shrink-0" />
              <span className="font-medium text-foreground max-w-[140px] truncate">{kpi.kpi_label}</span>
              <span className="text-destructive font-bold">
                {kpi.value_num !== null ? kpi.value_num.toLocaleString('fr-FR') : '—'}
                {kpi.unit ? ` ${kpi.unit}` : ''}
              </span>
            </button>
          ))}
        </div>

        {/* Dismiss all */}
        {!dismissed && criticalKpis.length > 0 && (
          <button
            onClick={() => setDismissed(true)}
            className="shrink-0 ml-auto rounded p-1 hover:bg-destructive/10"
            title="Fermer les KPI critiques"
          >
            <X className="h-3.5 w-3.5 text-destructive/60" />
          </button>
        )}
      </div>
    </div>
  );
}
