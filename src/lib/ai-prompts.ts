/**
 * AI Prompts Utility — COCKPIT ANSUT
 *
 * Module-specific prompt templates and data context builders
 * for the module-analysis edge function.
 */

/* ── Types ─────────────────────────────────────────────────── */

export type AnalysisModuleId =
  | 'accueil_strategique'
  | 'finance_execution'
  | 'finance_repartition'
  | 'cartographie_couverture'
  | 'gouvernance_ag'
  | 'gouvernance_ratios'
  | 'operationnel_disponibilite'
  | 'rh_effectif'
  | 'risque_registre'
  | 'projets_avancement'
  | 'decisions_cycle';

export interface AiAction {
  type: 'accelerate' | 'monitor' | 'investigate' | 'optimize' | 'escalate';
  description: string;
  impact: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ModuleAnalysisResult {
  recommandation: string;
  insights: string[];
  actions: AiAction[];
  score: number;
  status: 'success' | 'warning' | 'error';
}

/* ── Priority rules ────────────────────────────────────────── */

export const PRIORITY_RULES = {
  critique: { range: [8, 10], color: 'red', label: 'Critique' },
  haute: { range: [6, 8], color: 'orange', label: 'Haute' },
  moyenne: { range: [4, 6], color: 'yellow', label: 'Moyenne' },
  basse: { range: [0, 4], color: 'green', label: 'Basse' },
} as const;

export function getPriorityFromScore(score: number) {
  if (score >= 8) return PRIORITY_RULES.critique;
  if (score >= 6) return PRIORITY_RULES.haute;
  if (score >= 4) return PRIORITY_RULES.moyenne;
  return PRIORITY_RULES.basse;
}

/* ── Action type labels ────────────────────────────────────── */

export const ACTION_TYPE_LABELS: Record<AiAction['type'], { label: string; emoji: string }> = {
  accelerate: { label: 'Accélérer', emoji: '⚡' },
  monitor: { label: 'Surveiller', emoji: '👁️' },
  investigate: { label: 'Investiguer', emoji: '🔍' },
  optimize: { label: 'Optimiser', emoji: '⚙️' },
  escalate: { label: 'Escalader', emoji: '🚨' },
};

/* ── Context builders per module ───────────────────────────── */

export interface DashboardStatsContext {
  projectsTotal: number;
  projectsEnCours: number;
  risquesCritiques: number;
  risquesTotal: number;
  ptaObjectifs: number;
  ptaAvancement: number;
  budgetExecution: number;
  pendingDecisionsCount: number;
  healthScore: number;
}

export function buildAccueilContext(stats: DashboardStatsContext): string {
  return [
    `Projets : ${stats.projectsTotal} total, ${stats.projectsEnCours} en cours`,
    `Risques : ${stats.risquesCritiques} critiques sur ${stats.risquesTotal}`,
    `PTA : ${stats.ptaAvancement.toFixed(1)}% avancement, ${stats.ptaObjectifs} objectifs`,
    `Budget : ${stats.budgetExecution.toFixed(1)}% exécution`,
    `Health Score : ${stats.healthScore.toFixed(0)}/100`,
    `Décisions en attente : ${stats.pendingDecisionsCount}`,
  ].join('\n');
}

export interface DirectionBudgetContext {
  direction: string;
  year: number;
  total_budget: number;
  investments: number | null;
  charges: number | null;
  actual_amount: number | null;
  execution_rate: number | null;
}

export function buildFinanceExecutionContext(
  budgetTotal: number,
  montantExecute: number,
  tauxExecution: number,
  directionBudgets: DirectionBudgetContext[]
): string {
  const lines = [
    `Budget total : ${(budgetTotal / 1e9).toFixed(1)} Mrd FCFA`,
    `Montant exécuté : ${(montantExecute / 1e9).toFixed(1)} Mrd FCFA`,
    `Taux d'exécution : ${tauxExecution.toFixed(1)}%`,
    `Cible : 90%`,
    '',
    'Par direction :',
    ...directionBudgets.map(
      (d) =>
        `- ${d.direction} (${d.year}): Budget=${(d.total_budget / 1e9).toFixed(1)} Mrd, Exécution=${d.execution_rate?.toFixed(1) ?? 'N/A'}%`
    ),
  ];
  return lines.join('\n');
}

export function buildFinanceRepartitionContext(
  directionBudgets: DirectionBudgetContext[]
): string {
  return directionBudgets
    .map(
      (d) =>
        `${d.direction} (${d.year}): Budget=${(d.total_budget / 1e9).toFixed(1)} Mrd, Invest=${((d.investments ?? 0) / 1e9).toFixed(1)}, Charges=${((d.charges ?? 0) / 1e9).toFixed(1)}, Exéc=${d.execution_rate?.toFixed(1) ?? 'N/A'}%`
    )
    .join('\n');
}

export interface RiskContext {
  total: number;
  critiques: number;
  eleves: number;
  moyens: number;
  faibles: number;
  scoreGlobal: number;
  dmr: number;
}

export function buildRisqueContext(ctx: RiskContext): string {
  return [
    `Risques totaux : ${ctx.total}`,
    `Critiques : ${ctx.critiques}`,
    `Élevés : ${ctx.eleves}`,
    `Moyens : ${ctx.moyens}`,
    `Faibles : ${ctx.faibles}`,
    `Score global : ${ctx.scoreGlobal.toFixed(1)} (cible : 3.0)`,
    `DMR : ${ctx.dmr} risques en traitement`,
  ].join('\n');
}

export interface ProjectContext {
  total: number;
  avancement: number;
  critiques: number;
  enRetard: number;
  budgetTotal: number;
  budgetConsomme: number;
  tauxExecution: number;
}

export function buildProjetsContext(ctx: ProjectContext): string {
  return [
    `Projets totaux : ${ctx.total}`,
    `Avancement moyen : ${ctx.avancement.toFixed(1)}% (cible : 60%)`,
    `Projets critiques : ${ctx.critiques}`,
    `Projets en retard : ${ctx.enRetard}`,
    `Budget total : ${(ctx.budgetTotal / 1e9).toFixed(1)} Mrd FCFA`,
    `Budget consommé : ${(ctx.budgetConsomme / 1e9).toFixed(1)} Mrd FCFA (${ctx.tauxExecution.toFixed(1)}%)`,
  ].join('\n');
}

export interface RhContext {
  effectif: number;
  cible: number;
  ratioHF: number;
  turnover: number;
  recrutementEnCours: number;
}

export function buildRhContext(ctx: RhContext): string {
  return [
    `Effectif actuel : ${ctx.effectif} (cible : ${ctx.cible})`,
    `Ratio H/F : ${ctx.ratioHF.toFixed(2)} (cible : 0.40)`,
    `Turnover : ${ctx.turnover.toFixed(1)}%`,
    `Recrutements en cours : ${ctx.recrutementEnCours}`,
  ].join('\n');
}

export interface DecisionContext {
  total: number;
  enAttente: number;
  approuvees: number;
  rejetees: number;
  tempsAttente: number;
  tauxApprobation: number;
  critiquesEnAttente: number;
}

export function buildDecisionsContext(ctx: DecisionContext): string {
  return [
    `Décisions totales : ${ctx.total}`,
    `En attente : ${ctx.enAttente}`,
    `Approuvées : ${ctx.approuvees}`,
    `Rejetées : ${ctx.rejetees}`,
    `Temps d'attente moyen : ${ctx.tempsAttente.toFixed(1)} jours (cible : 2.0)`,
    `Taux d'approbation : ${ctx.tauxApprobation.toFixed(1)}%`,
    `Décisions critiques en attente : ${ctx.critiquesEnAttente}`,
  ].join('\n');
}

export interface GouvernanceAgContext {
  agDate: string;
  joursAvantAG: number;
  documentsPrets: number;
  documentsManquants: number;
  decisionsEnAttente: number;
}

export function buildGouvernanceAgContext(ctx: GouvernanceAgContext): string {
  return [
    `Date AG : ${ctx.agDate}`,
    `Jours avant AG : ${ctx.joursAvantAG}`,
    `Documents prêts : ${ctx.documentsPrets}`,
    `Documents manquants : ${ctx.documentsManquants}`,
    `Décisions en attente : ${ctx.decisionsEnAttente}`,
  ].join('\n');
}

export interface RatiosOhadaContext {
  liquidite: number;
  solvabilite: number;
  rentabilite: number;
  endettement: number;
}

export function buildRatiosOhadaContext(ctx: RatiosOhadaContext): string {
  return [
    `Liquidité : ${ctx.liquidite.toFixed(2)} (norme : 1.0)`,
    `Solvabilité : ${ctx.solvabilite.toFixed(2)} (norme : 0.5)`,
    `Rentabilité : ${ctx.rentabilite.toFixed(1)}% (norme : 10%)`,
    `Endettement : ${ctx.endettement.toFixed(2)} (norme : 0.5)`,
  ].join('\n');
}

/* ── Module labels for UI ──────────────────────────────────── */

export const MODULE_ANALYSIS_LABELS: Record<AnalysisModuleId, string> = {
  accueil_strategique: 'Indicateurs Stratégiques',
  finance_execution: 'Exécution Budgétaire',
  finance_repartition: 'Répartition Budgétaire',
  cartographie_couverture: 'Couverture Réseau',
  gouvernance_ag: 'Statut AG',
  gouvernance_ratios: 'Ratios OHADA',
  operationnel_disponibilite: 'Disponibilité Services',
  rh_effectif: 'Effectif & RH',
  risque_registre: 'Registre des Risques',
  projets_avancement: 'Avancement Projets',
  decisions_cycle: 'Cycle Décisionnel',
};

/* ── Seuils documentés ─────────────────────────────────────── */

export const THRESHOLDS = {
  finance: {
    executionVert: { min: 50, max: 100 },
    executionOrange: { min: 30, max: 50 },
    executionRouge: { max: 30 },
    ecartAlerte: 10,
    ecartCritique: 20,
    concentrationAlerte: 80,
    donsCA: 1,
    honorairesCA: 4,
    remunerationPresidentCA: 0.7,
  },
  cartographie: {
    couvertureExcellent: 98,
    couvertureConforme: 90,
    couvertureAlerte: 90,
  },
  gouvernance: {
    documentsDeadlineJours: 15,
    confirmationMinPct: 80,
    urgenceJours: 10,
    liquiditeNorme: 1.0,
    solvabiliteNorme: 0.5,
    rentabiliteNorme: 10,
    endettementNorme: 0.5,
    calendrierCompletionCible: 80,
    slaComplianceCible: 90,
  },
  operationnel: {
    disponibiliteCible: 99.9,
    disponibiliteAlerte: 99,
    mttrCible: 30,
    incidentsCritiquesCible: 0,
  },
  rh: {
    effectifCible: 250,
    effectifAlertePct: 95,
    ratioHFCible: 0.40,
    ratioHFAlerte: 0.35,
    turnoverCible: 5,
  },
  risque: {
    scoreGlobalCible: 3.0,
    scoreAlerte: 4,
    niveaux: {
      faible: { min: 1, max: 4 },
      modere: { min: 5, max: 8 },
      eleve: { min: 9, max: 12 },
      critique: { min: 15, max: 16 },
      extreme: { min: 20, max: 25 },
    },
  },
  projets: {
    avancementCible: 60,
    avancementAlerte: 50,
    budgetExecutionCible: 90,
  },
  decisions: {
    enAttenteAlerte: 5,
    tempsAttenteCible: 2,
    tauxApprobationCible: 70,
    tauxRejetAlerte: 30,
  },
} as const;
