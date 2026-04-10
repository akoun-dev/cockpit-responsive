import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns/format';

export interface DashboardStats {
  projectsTotal: number;
  projectsEnCours: number;
  projectsEnRetard: number;
  projectsCritiques: number;
  risquesCritiques: number;
  risquesModeres: number;
  risquesSousControle: number;
  risquesTotal: number;
  ptaObjectifs: number;
  ptaAvancement: number;
  budgetTotal: number;
  budgetExecution: number;
  budgetEngage: number;
  budgetDisponible: number;
  pendingDecisionsCount: number;
  healthScore: number;
  serviceUniverselIndex: number;
  coverageZones: number;
  sitesActifs: number;
  sitesConstruction: number;
}

async function fetchDashboardStats(): Promise<DashboardStats> {
  const [projectsRes, risksRes, ptaRes, budgetRes, pendingRes, geoZonesRes, geoSitesRes] = await Promise.all([
    supabase.from('projects').select('id, status, progress, risk_level'),
    supabase.from('risks').select('id, residual_risk_score'),
    supabase.from('pta_objectives').select('id, current_value, target_value'),
    supabase.from('direction_budgets').select('total_budget, actual_amount, committed_amount'),
    supabase.from('pending_decisions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('geo_coverage_zones').select('id', { count: 'exact', head: true }),
    supabase.from('geo_sites').select('id, status'),
  ]);

  const projects = projectsRes.data ?? [];
  const projectsTotal = projects.length;
  const projectsEnCours = projects.filter((p) => p.status === 'en_cours').length;
  const projectsEnRetard = projects.filter((p) => p.status === 'en_retard').length;
  const projectsCritiques = projects.filter((p) => p.risk_level === 'high' || p.risk_level === 'critical').length;

  const risks = risksRes.data ?? [];
  const risquesTotal = risks.length;
  const risquesCritiques = risks.filter((r) => (r.residual_risk_score ?? 0) >= 9).length;
  const risquesModeres = risks.filter((r) => { const s = r.residual_risk_score ?? 0; return s >= 4 && s < 9; }).length;
  const risquesSousControle = risquesTotal - risquesCritiques - risquesModeres;

  const objectives = ptaRes.data ?? [];
  const ptaObjectifs = objectives.length;
  let ptaAvancement = 0;
  if (objectives.length > 0) {
    const progressions = objectives.map((o) => {
      if (!o.target_value || o.target_value === 0) return 0;
      return ((o.current_value ?? 0) / o.target_value) * 100;
    });
    ptaAvancement = progressions.reduce((a, b) => a + b, 0) / progressions.length;
  }

  const budgets = budgetRes.data ?? [];
  let budgetExecution = 0;
  let budgetEngage = 0;
  let budgetDisponible = 0;
  if (budgets.length > 0) {
    const totalBudget = budgets.reduce((s, b) => s + (b.total_budget ?? 0), 0);
    const totalActual = budgets.reduce((s, b) => s + (b.actual_amount ?? 0), 0);
    const totalCommitted = budgets.reduce((s, b) => s + (b.committed_amount ?? 0), 0);
    budgetExecution = totalBudget > 0 ? (totalActual / totalBudget) * 100 : 0;
    budgetEngage = totalCommitted;
    budgetDisponible = totalBudget - totalCommitted - totalActual;
  }

  const pendingDecisionsCount = pendingRes.count ?? 0;

  const coverageZones = geoZonesRes.count ?? 0;
  const sites = geoSitesRes.data ?? [];
  const sitesActifs = sites.filter((s) => s.status === 'actif').length;
  const sitesConstruction = sites.filter((s) => s.status === 'en_construction').length;

  // Health Score: 4 dimensions à 25% chacune
  const budgetScore = Math.min(budgetExecution, 100);
  const ptaScore = Math.min(ptaAvancement, 100);
  const risqueScore = risquesTotal > 0 ? Math.max(0, 100 - (risquesCritiques / risquesTotal) * 100) : 100;
  const projetScore = projectsTotal > 0 ? (projectsEnCours / projectsTotal) * 100 : 0;
  const healthScore = (budgetScore + ptaScore + risqueScore + projetScore) / 4;

  // Indice Service Universel: moyenne connectivité, inclusion, couverture
  const connectiviteScore = Math.min((coverageZones / 100) * 100, 100);
  const couvertureScore = Math.min(((sitesActifs + sitesConstruction) / Math.max(sites.length, 1)) * 100, 100);
  const serviceUniverselIndex = (connectiviteScore + ptaScore + couvertureScore + budgetScore) / 4;

  return {
    projectsTotal,
    projectsEnCours,
    projectsEnRetard,
    projectsCritiques,
    risquesCritiques,
    risquesModeres,
    risquesSousControle,
    risquesTotal,
    ptaObjectifs,
    ptaAvancement,
    budgetTotal: budgets.reduce((s, b) => s + (b.total_budget ?? 0), 0),
    budgetExecution,
    budgetEngage,
    budgetDisponible,
    pendingDecisionsCount,
    healthScore,
    serviceUniverselIndex,
    coverageZones,
    sitesActifs,
    sitesConstruction,
  };
}

export function useDashboardStats() {
  const query = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: fetchDashboardStats,
    staleTime: 60_000,
  });

  /** Pre-formatted context string for SUTA IA prompts — single source of truth */
  const sutaContext = useMemo(() => {
    const s = query.data;
    if (!s) return '';
    const today = format(new Date(), 'dd/MM/yyyy');
    const zeroWarnings: string[] = [];
    if (s.budgetExecution === 0) zeroWarnings.push('BUDGET EXÉCUTION À 0% — BLOCAGE TOTAL');
    if (s.ptaAvancement === 0) zeroWarnings.push('PTA AVANCEMENT À 0% — ARRÊT TOTAL');

    return [
      `[DONNÉES RÉELLES BDD — ${today}]`,
      zeroWarnings.length > 0 ? `⚠️ ALERTES CRITIQUES : ${zeroWarnings.join(' | ')}` : '',
      `- Budget total : ${Math.round(s.budgetTotal).toLocaleString('fr-FR')} FCFA`,
      `- Budget engagé : ${Math.round(s.budgetEngage).toLocaleString('fr-FR')} FCFA`,
      `- Budget exécution : ${s.budgetExecution === 0 ? '0% (ZÉRO POURCENT — AUCUNE EXÉCUTION)' : `${Math.round(s.budgetExecution)}%`}`,
      `- Budget disponible : ${Math.round(s.budgetDisponible).toLocaleString('fr-FR')} FCFA`,
      `- Projets total : ${s.projectsTotal}, en cours : ${s.projectsEnCours}, en retard : ${s.projectsEnRetard}, critiques : ${s.projectsCritiques}`,
      `- Risques total : ${s.risquesTotal}, critiques : ${s.risquesCritiques}, modérés : ${s.risquesModeres}`,
      `- PTA objectifs : ${s.ptaObjectifs}, avancement : ${s.ptaAvancement === 0 ? '0% (ZÉRO)' : `${Math.round(s.ptaAvancement)}%`}`,
      `- Décisions en attente : ${s.pendingDecisionsCount}`,
      `- Health Score : ${Math.round(s.healthScore)}/100`,
      `- ISU : ${Math.round(s.serviceUniverselIndex)}/100`,
      `- Sites actifs : ${s.sitesActifs}, en construction : ${s.sitesConstruction}`,
    ].filter(Boolean).join('\n');
  }, [query.data]);

  return { ...query, sutaContext };
}
