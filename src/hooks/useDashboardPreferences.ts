import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface WidgetDef {
  id: string;
  label: string;
  icon: string; // lucide icon name
}

export const ALL_WIDGETS: WidgetDef[] = [
  { id: 'strategic_banner', label: 'Synthèse Stratégique IA', icon: 'Bot' },
  { id: 'health_score', label: 'Health Score', icon: 'Activity' },
  { id: 'pending_decisions', label: 'Décisions en attente', icon: 'AlertTriangle' },
  { id: 'ag_countdown', label: 'Prochaine AG', icon: 'Calendar' },
  { id: 'dashboard_summary', label: 'Indicateurs clés', icon: 'BarChart3' },
  { id: 'domain_gouvernance', label: 'Gouvernance', icon: 'Scale' },
  { id: 'domain_finance', label: 'Finance', icon: 'Wallet' },
  { id: 'domain_operationnel', label: 'Opérationnel', icon: 'Settings' },
  { id: 'domain_rh', label: 'Ressources Humaines', icon: 'Users' },
  { id: 'domain_risque', label: 'Appétence au Risque', icon: 'ShieldAlert' },
  { id: 'domain_pta', label: 'Plan de Travail Annuel', icon: 'Target' },
];

const DEFAULT_ORDER = ALL_WIDGETS.map((w) => w.id);

export interface DashboardPrefs {
  widgetOrder: string[];
  hiddenWidgets: string[];
}

export function useDashboardPreferences() {
  const [prefs, setPrefs] = useState<DashboardPrefs>({
    widgetOrder: DEFAULT_ORDER,
    hiddenWidgets: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPrefs();
  }, []);

  async function loadPrefs() {
    setLoading(true);
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;
    if (!userId) { setLoading(false); return; }

    const { data } = await supabase
      .from('dashboard_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (data) {
      setPrefs({
        widgetOrder: data.widget_order ?? DEFAULT_ORDER,
        hiddenWidgets: data.hidden_widgets ?? [],
      });
    }
    setLoading(false);
  }

  const savePrefs = useCallback(async (newPrefs: DashboardPrefs) => {
    setPrefs(newPrefs);
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;
    if (!userId) return;

    await supabase.from('dashboard_preferences').upsert(
      {
        user_id: userId,
        widget_order: newPrefs.widgetOrder,
        hidden_widgets: newPrefs.hiddenWidgets,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  }, []);

  const toggleWidget = useCallback((widgetId: string) => {
    setPrefs((prev) => {
      const hidden = prev.hiddenWidgets.includes(widgetId)
        ? prev.hiddenWidgets.filter((id) => id !== widgetId)
        : [...prev.hiddenWidgets, widgetId];
      const next = { ...prev, hiddenWidgets: hidden };
      // Save asynchronously
      savePrefs(next);
      return next;
    });
  }, [savePrefs]);

  const reorderWidgets = useCallback((newOrder: string[]) => {
    setPrefs((prev) => {
      const next = { ...prev, widgetOrder: newOrder };
      savePrefs(next);
      return next;
    });
  }, [savePrefs]);

  const resetToDefaults = useCallback(() => {
    const defaults: DashboardPrefs = { widgetOrder: DEFAULT_ORDER, hiddenWidgets: [] };
    savePrefs(defaults);
    setPrefs(defaults);
  }, [savePrefs]);

  const isVisible = useCallback((widgetId: string) => {
    return !prefs.hiddenWidgets.includes(widgetId);
  }, [prefs.hiddenWidgets]);

  const visibleWidgets = prefs.widgetOrder.filter((id) => !prefs.hiddenWidgets.includes(id));

  return {
    prefs,
    loading,
    visibleWidgets,
    isVisible,
    savePrefs,
    toggleWidget,
    reorderWidgets,
    resetToDefaults,
    allWidgets: ALL_WIDGETS,
  };
}
