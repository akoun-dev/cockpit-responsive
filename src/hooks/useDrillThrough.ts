import { useAppStore } from '@/stores/useAppStore';
import { useCallback } from 'react';
import type { ScreenId } from '@/types';

/**
 * NAV-09: Cross-module drill-through navigation.
 * Maps KPI codes to their source modules for drill-through.
 */

const KPI_MODULE_MAP: Record<string, ScreenId> = {
  // Finance KPIs → finance screen
  FIN_: 'finance',
  // Governance KPIs → gouvernance screen
  GOV_: 'gouvernance',
  // RH KPIs → rh screen
  RH_: 'rh',
  // Risk KPIs → risque screen
  RIS_: 'risque',
  // Operational KPIs → operationnel screen
  OPE_: 'operationnel',
  // PTA KPIs → pta screen
  PTA_: 'pta',
  // P2P KPIs → processus_p2p screen
  P2P_: 'processus_p2p',
  // Decision KPIs → historique_decisions screen
  DEC_: 'historique_decisions',
};

function resolveModule(kpiCode: string): ScreenId | null {
  for (const [prefix, screen] of Object.entries(KPI_MODULE_MAP)) {
    if (kpiCode.startsWith(prefix)) return screen;
  }
  return null;
}

export function useDrillThrough() {
  const { setActiveScreen, setSelectedKpiCode } = useAppStore();

  const drillTo = useCallback(
    (kpiCode: string) => {
      const module = resolveModule(kpiCode);
      if (module) {
        setActiveScreen(module);
        setSelectedKpiCode(kpiCode);
      }
    },
    [setActiveScreen, setSelectedKpiCode]
  );

  const drillToModule = useCallback(
    (screen: ScreenId, kpiCode?: string) => {
      setActiveScreen(screen);
      if (kpiCode) setSelectedKpiCode(kpiCode);
    },
    [setActiveScreen, setSelectedKpiCode]
  );

  return { drillTo, drillToModule, resolveModule };
}
