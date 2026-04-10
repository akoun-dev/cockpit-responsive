import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { UserProfile, GlobalFilters, KpiAlert, ScreenId } from '@/types';

interface AppState {
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;

  activeScreen: ScreenId;
  screenHistory: ScreenId[];
  setActiveScreen: (screen: ScreenId) => void;
  goBack: () => void;
  canGoBack: boolean;

  // KPI drill-down
  selectedKpiCode: string | null;
  setSelectedKpiCode: (code: string | null) => void;

  filters: GlobalFilters;
  setFilters: (filters: Partial<GlobalFilters>) => void;
  resetFilters: () => void;

  alerts: KpiAlert[];
  unreadCount: number;
  setAlerts: (alerts: KpiAlert[]) => void;
  markAlertRead: (id: string) => void;

  isSidebarOpen: boolean;
  toggleSidebar: () => void;

  cockpitMode: 'ia' | 'manual';
  setCockpitMode: (mode: 'ia' | 'manual') => void;

  healthScore: number;
  setHealthScore: (score: number) => void;

  focusedWidget: string | null;
  setFocusedWidget: (id: string | null) => void;

  presentationMode: boolean;
  togglePresentationMode: () => void;
}

const DEFAULT_FILTERS: GlobalFilters = {
  year: 2026,
  quarter: null,
  month: null,
  startDate: null,
  endDate: null,
  direction: null,
  region: null,
  project: null,
};

export const useAppStore = create<AppState>()(
  devtools(
    (set, get) => ({
      user: null,
      setUser: (user) => set({ user }),

      activeScreen: 'accueil',
      screenHistory: [],
      canGoBack: false,
      setActiveScreen: (screen) => {
        const current = get().activeScreen;
        if (screen === current) return;
        const history = [...get().screenHistory, current].slice(-20);
        set({ activeScreen: screen, screenHistory: history, canGoBack: history.length > 0, selectedKpiCode: null });
      },
      goBack: () => {
        const history = [...get().screenHistory];
        const prev = history.pop();
        if (prev) {
          set({ activeScreen: prev, screenHistory: history, canGoBack: history.length > 0, selectedKpiCode: null });
        }
      },

      selectedKpiCode: null,
      setSelectedKpiCode: (code) => set({ selectedKpiCode: code }),

      filters: DEFAULT_FILTERS,
      setFilters: (partial) =>
        set((s) => ({ filters: { ...s.filters, ...partial } })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),

      alerts: [],
      unreadCount: 0,
      setAlerts: (alerts) =>
        set({ alerts, unreadCount: alerts.filter((a) => !a.isRead).length }),
      markAlertRead: (id) =>
        set((s) => ({
          alerts: s.alerts.map((a) =>
            a.id === id ? { ...a, isRead: true } : a
          ),
          unreadCount: Math.max(0, s.unreadCount - 1),
        })),

      isSidebarOpen: true,
      toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),

      cockpitMode: 'ia',
      setCockpitMode: (mode) => set({ cockpitMode: mode }),

      healthScore: 50,
      setHealthScore: (score) => set({ healthScore: score }),

      focusedWidget: null,
      setFocusedWidget: (id) => set({ focusedWidget: id }),

      presentationMode: false,
      togglePresentationMode: () => set((s) => ({ presentationMode: !s.presentationMode })),
    }),
    { name: 'ansut-cockpit' }
  )
);
