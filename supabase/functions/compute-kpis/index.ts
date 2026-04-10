import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonRes(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function kpiStatus(value: number, green: number, orange: number, inverse = false): string {
  if (inverse) return value <= green ? "green" : value <= orange ? "orange" : "red";
  return value >= green ? "green" : value >= orange ? "orange" : "red";
}

const YEAR = new Date().getFullYear();

type KpiRow = {
  screen: string; category: string; kpi_code: string; kpi_label: string;
  value_num: number | null; value_text?: string | null; unit: string;
  target_num?: number | null; target_text?: string | null; period_year: number; status: string; source: string;
};

// ═══════════════ P2P KPIs ═══════════════
async function computeP2P(supabase: ReturnType<typeof createClient>): Promise<KpiRow[]> {
  const kpis: KpiRow[] = [];
  const { data: p2pData } = await supabase.from("p2p_timeline").select("*");
  const pipelines = p2pData ?? [];
  if (pipelines.length === 0) return kpis;

  kpis.push({
    screen: "processus_p2p", category: "Synthèse", kpi_code: "P2P-TOTAL",
    kpi_label: "Dossiers P2P actifs", value_num: pipelines.length, unit: "",
    target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
  });

  const slaValues = pipelines.filter(p => p.sla_compliance != null).map(p => Number(p.sla_compliance));
  const avgSla = slaValues.length > 0 ? Math.round(slaValues.reduce((a, b) => a + b, 0) / slaValues.length) : null;
  if (avgSla != null) {
    kpis.push({
      screen: "processus_p2p", category: "Performance", kpi_code: "P2P-SLA",
      kpi_label: "Conformité SLA moyenne", value_num: avgSla, unit: "%",
      target_num: 90, period_year: YEAR, status: kpiStatus(avgSla, 90, 70), source: "auto-compute",
    });
  }

  const delayed = pipelines.filter(p => p.status === "delayed").length;
  const delayRate = Math.round((delayed / pipelines.length) * 100);
  kpis.push({
    screen: "processus_p2p", category: "Performance", kpi_code: "P2P-DELAY-RATE",
    kpi_label: "Taux de dossiers en retard", value_num: delayRate, unit: "%",
    target_num: 10, period_year: YEAR, status: kpiStatus(delayRate, 10, 25, true), source: "auto-compute",
  });

  const totalAmount = pipelines.reduce((s, p) => s + Number(p.amount || 0), 0);
  kpis.push({
    screen: "processus_p2p", category: "Finance", kpi_code: "P2P-AMOUNT",
    kpi_label: "Montant total engagé P2P", value_num: Math.round(totalAmount), unit: "FCFA",
    target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
  });

  const stepCounts: Record<string, number> = {};
  for (const p of pipelines) {
    const step = p.current_step || "inconnu";
    stepCounts[step] = (stepCounts[step] || 0) + 1;
  }
  for (const [step, count] of Object.entries(stepCounts)) {
    kpis.push({
      screen: "processus_p2p", category: "Pipeline", kpi_code: `P2P-STEP-${step}`,
      kpi_label: `Dossiers à l'étape ${step}`, value_num: count, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  // ── P2P Performance EB KPIs ──

  // 1. Délai moyen EB → DA
  const ebDaDelays: number[] = [];
  for (const p of pipelines) {
    const ebDate = p.eb_emission_date;
    const sd = p.step_dates as Record<string, string> | null;
    const daDate = sd?.DA;
    if (ebDate && daDate) {
      const diff = (new Date(daDate).getTime() - new Date(ebDate).getTime()) / (1000 * 60 * 60 * 24);
      if (diff >= 0 && diff < 365) ebDaDelays.push(diff);
    }
  }
  if (ebDaDelays.length > 0) {
    const avgEbDa = Math.round((ebDaDelays.reduce((a, b) => a + b, 0) / ebDaDelays.length) * 10) / 10;
    kpis.push({
      screen: "processus_p2p", category: "Performance EB", kpi_code: "P2P-DELAI-EB-DA",
      kpi_label: "Délai moyen EB → DA", value_num: avgEbDa, unit: "jours",
      target_num: 15, period_year: YEAR, status: kpiStatus(avgEbDa, 15, 30, true), source: "auto-compute",
    });
  }

  // 2. Délai moyen REC_DJMG → Affectation acheteur
  const djmgAffDelays: number[] = [];
  for (const p of pipelines) {
    const djmg = p.eb_reception_djmg_date;
    const aff = p.eb_affectation_acheteur_date;
    if (djmg && aff) {
      const diff = (new Date(aff).getTime() - new Date(djmg).getTime()) / (1000 * 60 * 60 * 24);
      if (diff >= 0 && diff < 365) djmgAffDelays.push(diff);
    }
  }
  if (djmgAffDelays.length > 0) {
    const avgDjmgAff = Math.round((djmgAffDelays.reduce((a, b) => a + b, 0) / djmgAffDelays.length) * 10) / 10;
    kpis.push({
      screen: "processus_p2p", category: "Performance EB", kpi_code: "P2P-DELAI-DJMG-AFF",
      kpi_label: "Délai moyen DJMG → Affectation", value_num: avgDjmgAff, unit: "jours",
      target_num: 5, period_year: YEAR, status: kpiStatus(avgDjmgAff, 5, 10, true), source: "auto-compute",
    });
  }

  // 3. Taux de rejet des EB
  const ebTotal = pipelines.filter(p => p.eb_number || p.eb_emission_date).length;
  if (ebTotal > 0) {
    const rejected = pipelines.filter(p => {
      const hasEB = p.eb_number || p.eb_emission_date;
      if (!hasEB) return false;
      const sd = p.step_dates as Record<string, string> | null;
      const hasDA = sd?.DA;
      return (p.status === "cancelled" || (p.eb_cloture === true && !hasDA));
    }).length;
    const rejectRate = Math.round((rejected / ebTotal) * 1000) / 10;
    kpis.push({
      screen: "processus_p2p", category: "Performance EB", kpi_code: "P2P-REJET-EB",
      kpi_label: "Taux de rejet des EB", value_num: rejectRate, unit: "%",
      target_num: 5, period_year: YEAR, status: kpiStatus(rejectRate, 5, 15, true), source: "auto-compute",
    });
  }

  // 4. Performance par acheteur (délai moyen EB→DA)
  const buyerDelays: Record<string, number[]> = {};
  for (const p of pipelines) {
    const buyer = p.acheteur;
    if (!buyer) continue;
    const ebDate = p.eb_emission_date;
    const sd = p.step_dates as Record<string, string> | null;
    const daDate = sd?.DA;
    if (ebDate && daDate) {
      const diff = (new Date(daDate).getTime() - new Date(ebDate).getTime()) / (1000 * 60 * 60 * 24);
      if (diff >= 0 && diff < 365) {
        if (!buyerDelays[buyer]) buyerDelays[buyer] = [];
        buyerDelays[buyer].push(diff);
      }
    }
  }
  for (const [buyer, delays] of Object.entries(buyerDelays)) {
    const avg = Math.round((delays.reduce((a, b) => a + b, 0) / delays.length) * 10) / 10;
    kpis.push({
      screen: "processus_p2p", category: "Performance Acheteurs", kpi_code: `P2P-PERF-${buyer.replace(/\s+/g, '_').substring(0, 20)}`,
      kpi_label: `Délai moyen EB→DA (${buyer})`, value_num: avg, unit: "jours",
      target_num: 15, period_year: YEAR, status: kpiStatus(avg, 15, 30, true), source: "auto-compute",
    });
  }

  return kpis;
}

// ═══════════════ RH KPIs ═══════════════
async function computeRH(supabase: ReturnType<typeof createClient>): Promise<KpiRow[]> {
  const kpis: KpiRow[] = [];
  const [{ data: empData }, { data: trainingData }, { data: empStatsData }, { data: allEmpData }, { data: budgetLineData }] = await Promise.all([
    supabase.from("employees").select("*").eq("status", "actif"),
    supabase.from("hr_training").select("*").eq("year", YEAR),
    supabase.from("employee_stats").select("*").eq("year", YEAR),
    supabase.from("employees").select("id, status, hire_date, direction"),
    supabase.from("budget_lines").select("*").eq("year", YEAR).ilike("programme", "%personnel%"),
  ]);
  const employees = empData ?? [];
  const trainings = trainingData ?? [];
  const empStats = empStatsData ?? [];
  const allEmployees = allEmpData ?? [];
  const budgetLines = budgetLineData ?? [];
  if (employees.length === 0) return kpis;

  kpis.push({
    screen: "rh", category: "Effectifs", kpi_code: "RH-EFFECTIF",
    kpi_label: "Effectif total actif", value_num: employees.length, unit: "",
    target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
  });

  const females = employees.filter(e => e.gender === "F").length;
  const femaleRate = Math.round((females / employees.length) * 100);
  kpis.push({
    screen: "rh", category: "Effectifs", kpi_code: "RH-GENDER-F",
    kpi_label: "Taux de féminisation", value_num: femaleRate, unit: "%",
    target_num: 30, period_year: YEAR, status: kpiStatus(femaleRate, 30, 20), source: "auto-compute",
  });

  // Répartition par direction (top 8)
  const dirCounts: Record<string, number> = {};
  for (const e of employees) {
    const dir = e.direction || "Non affecté";
    dirCounts[dir] = (dirCounts[dir] || 0) + 1;
  }
  const topDirs = Object.entries(dirCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  for (const [dir, count] of topDirs) {
    kpis.push({
      screen: "rh", category: "Répartition", kpi_code: `RH-DIR-${dir.replace(/\s+/g, '_').substring(0, 20)}`,
      kpi_label: `Effectif ${dir}`, value_num: count, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  // Ancienneté moyenne
  const today = new Date();
  const hireDates = employees.filter(e => e.hire_date).map(e => {
    const d = new Date(e.hire_date!);
    return (today.getTime() - d.getTime()) / (365.25 * 24 * 3600 * 1000);
  });
  if (hireDates.length > 0) {
    const avgSeniority = Math.round((hireDates.reduce((a, b) => a + b, 0) / hireDates.length) * 10) / 10;
    kpis.push({
      screen: "rh", category: "Effectifs", kpi_code: "RH-ANCIENNETE",
      kpi_label: "Ancienneté moyenne", value_num: avgSeniority, unit: "ans",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  // Répartition par type de contrat
  const contractCounts: Record<string, number> = {};
  for (const e of employees) {
    const ct = e.contract_type || "CDI";
    contractCounts[ct] = (contractCounts[ct] || 0) + 1;
  }
  for (const [ct, count] of Object.entries(contractCounts)) {
    kpis.push({
      screen: "rh", category: "Contrats", kpi_code: `RH-CT-${ct}`,
      kpi_label: `Effectif ${ct}`, value_num: count, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  // Croissance effectifs (YoY)
  const thisYearHires = employees.filter(e => e.hire_date && new Date(e.hire_date).getFullYear() === YEAR).length;
  const lastYearHires = employees.filter(e => e.hire_date && new Date(e.hire_date).getFullYear() === YEAR - 1).length;
  const growthRate = lastYearHires > 0 ? Math.round(((thisYearHires - lastYearHires) / lastYearHires) * 100) : null;
  if (growthRate !== null) {
    kpis.push({
      screen: "rh", category: "Effectifs", kpi_code: "RH-GROWTH",
      kpi_label: "Croissance effectifs (YoY)", value_num: growthRate, unit: "%",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  // NEW: Ratio admin/technique
  const adminCount = employees.filter(e => (e.category || "technique") === "administratif").length;
  const techCount = employees.length - adminCount;
  const adminTechRatio = employees.length > 0 ? Math.round((adminCount / employees.length) * 100) : 0;
  kpis.push({
    screen: "rh", category: "Structure", kpi_code: "RH-ADMIN-TECH",
    kpi_label: "Ratio personnel administratif", value_num: adminTechRatio, unit: "%",
    target_num: 30, period_year: YEAR, status: kpiStatus(adminTechRatio, 30, 50, true), source: "auto-compute",
  });
  kpis.push({
    screen: "rh", category: "Structure", kpi_code: "RH-TECH-COUNT",
    kpi_label: "Personnel technique", value_num: techCount, unit: "",
    target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
  });

  // NEW: Taux d'encadrement (cadres / total)
  const cadres = employees.filter(e => (e.grade || "agent") === "cadre").length;
  const encadrementRate = Math.round((cadres / employees.length) * 100);
  kpis.push({
    screen: "rh", category: "Structure", kpi_code: "RH-ENCADREMENT",
    kpi_label: "Taux d'encadrement", value_num: encadrementRate, unit: "%",
    target_num: 25, period_year: YEAR, status: kpiStatus(encadrementRate, 20, 10), source: "auto-compute",
  });

  // NEW: Formation KPIs
  if (trainings.length > 0) {
    const completed = trainings.filter(t => t.status === "completed");
    const planned = trainings.filter(t => t.status !== "cancelled");
    const execFormation = planned.length > 0 ? Math.round((completed.length / planned.length) * 100) : 0;
    kpis.push({
      screen: "rh", category: "Formation", kpi_code: "RH-FORMATION-EXEC",
      kpi_label: "Taux exécution plan formation", value_num: execFormation, unit: "%",
      target_num: 80, period_year: YEAR, status: kpiStatus(execFormation, 80, 50), source: "auto-compute",
    });

    const withScores = completed.filter(t => t.satisfaction_score != null);
    if (withScores.length > 0) {
      const avgSatisfaction = Math.round((withScores.reduce((s, t) => s + Number(t.satisfaction_score), 0) / withScores.length) * 10) / 10;
      kpis.push({
        screen: "rh", category: "Formation", kpi_code: "RH-FORMATION-SATISFACTION",
        kpi_label: "Satisfaction apprenants (sur 5)", value_num: avgSatisfaction, unit: "/5",
        target_num: 4, period_year: YEAR, status: avgSatisfaction >= 4 ? "green" : avgSatisfaction >= 3 ? "orange" : "red", source: "auto-compute",
      });
    }

    const totalParticipants = completed.reduce((s, t) => s + Number(t.participants_count || 0), 0);
    kpis.push({
      screen: "rh", category: "Formation", kpi_code: "RH-FORMATION-PARTICIPANTS",
      kpi_label: "Personnes formées", value_num: totalParticipants, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });

    const budgetFormation = trainings.reduce((s, t) => s + Number(t.budget_allocated || 0), 0);
    const budgetFormConsumed = trainings.reduce((s, t) => s + Number(t.budget_consumed || 0), 0);
    if (budgetFormation > 0) {
      const formBudgetExec = Math.round((budgetFormConsumed / budgetFormation) * 100);
      kpis.push({
        screen: "rh", category: "Formation", kpi_code: "RH-FORMATION-BUDGET",
        kpi_label: "Exécution budget formation", value_num: formBudgetExec, unit: "%",
        target_num: 80, period_year: YEAR, status: kpiStatus(formBudgetExec, 80, 50), source: "auto-compute",
      });
    }
  }

  // NEW: Charges personnel / CA (from governance_ratios)
  const { data: ratioData } = await supabase.from("governance_ratios").select("*").eq("code", "charges_personnel_ca").limit(1);
  if (ratioData && ratioData.length > 0) {
    const r = ratioData[0];
    kpis.push({
      screen: "rh", category: "Coûts", kpi_code: "RH-CHARGES-CA",
      kpi_label: "Ratio charges personnel / CA", value_num: r.current_value, unit: "%",
      target_num: r.target_value, period_year: YEAR,
      status: r.current_value != null && r.target_value != null
        ? (r.current_value <= r.target_value ? "green" : r.current_value <= r.target_value * 1.2 ? "orange" : "red")
        : "neutral",
      source: "auto-compute",
    });
  }

  // NEW: Taux d'absentéisme (CDC #08) — from employee_stats.presence_rate
  if (empStats.length > 0) {
    const avgPresence = empStats.reduce((s, es) => s + Number(es.presence_rate || 100), 0) / empStats.length;
    const absenteisme = Math.round((100 - avgPresence) * 10) / 10;
    kpis.push({
      screen: "rh", category: "Effectifs", kpi_code: "RH-ABSENTEISME",
      kpi_label: "Taux d'absentéisme", value_num: absenteisme, unit: "%",
      target_num: 5, period_year: YEAR, status: kpiStatus(absenteisme, 5, 10, true), source: "auto-compute",
    });
  } else {
    kpis.push({
      screen: "rh", category: "Effectifs", kpi_code: "RH-ABSENTEISME",
      kpi_label: "Taux d'absentéisme", value_num: null, unit: "%",
      target_num: 5, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  // NEW: Taux de turnover (CDC #01) — inactifs / effectif moyen
  const inactifs = allEmployees.filter(e => e.status === "inactif").length;
  const totalEmp = allEmployees.length;
  const turnover = totalEmp > 0 ? Math.round((inactifs / totalEmp) * 1000) / 10 : null;
  kpis.push({
    screen: "rh", category: "Effectifs", kpi_code: "RH-TURNOVER",
    kpi_label: "Taux de turnover", value_num: turnover, unit: "%",
    target_num: 10, period_year: YEAR, status: turnover != null ? kpiStatus(turnover, 10, 20, true) : "neutral", source: "auto-compute",
  });

  // NEW: Masse salariale (from budget_lines RH)
  const masseSalariale = budgetLines.reduce((s, bl) => s + Number(bl.budget_amount || 0), 0);
  if (masseSalariale > 0) {
    kpis.push({
      screen: "rh", category: "Coûts", kpi_code: "RH-MASSE-SALARIALE",
      kpi_label: "Masse salariale", value_num: Math.round(masseSalariale), unit: "FCFA",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  return kpis;
}

// ═══════════════ Finance KPIs ═══════════════
async function computeFinance(supabase: ReturnType<typeof createClient>): Promise<KpiRow[]> {
  const kpis: KpiRow[] = [];
  const [{ data: vtData }, { data: budgetData }, { data: ratios }] = await Promise.all([
    supabase.from("vendor_transactions").select("*"),
    supabase.from("direction_budgets").select("*").eq("year", YEAR),
    supabase.from("governance_ratios").select("*"),
  ]);
  const transactions = vtData ?? [];
  const budgets = budgetData ?? [];
  const allRatios = ratios ?? [];

  // Transaction KPIs
  if (transactions.length > 0) {
    const invoices = transactions.filter(t => t.trans_type === "Invoice");
    const payments = transactions.filter(t => t.trans_type === "Payment");
    const openTx = transactions.filter(t => !t.is_closed);
    const openAmount = openTx.reduce((s, t) => s + Math.abs(Number(t.amount || 0)), 0);

    kpis.push({
      screen: "finance", category: "Transactions D365", kpi_code: "FIN-TX-TOTAL",
      kpi_label: "Transactions fournisseurs", value_num: transactions.length, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
    kpis.push({
      screen: "finance", category: "Transactions D365", kpi_code: "FIN-INVOICES",
      kpi_label: "Factures fournisseurs", value_num: invoices.length, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
    kpis.push({
      screen: "finance", category: "Transactions D365", kpi_code: "FIN-PAYMENTS",
      kpi_label: "Paiements fournisseurs", value_num: payments.length, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });

    const closedRate = Math.round(((transactions.length - openTx.length) / transactions.length) * 100);
    kpis.push({
      screen: "finance", category: "Transactions D365", kpi_code: "FIN-CLOSED-RATE",
      kpi_label: "Taux de lettrage", value_num: closedRate, unit: "%",
      target_num: 85, period_year: YEAR, status: kpiStatus(closedRate, 85, 60), source: "auto-compute",
    });
    kpis.push({
      screen: "finance", category: "Transactions D365", kpi_code: "FIN-OPEN-AMOUNT",
      kpi_label: "Montant ouvert fournisseurs", value_num: Math.round(openAmount), unit: "FCFA",
      target_num: null, period_year: YEAR, status: openAmount > 0 ? "orange" : "green", source: "auto-compute",
    });

    // Top 5 vendors
    const vendorOpen: Record<string, number> = {};
    for (const t of openTx) {
      const v = t.vendor_name || t.vendor_account || "Inconnu";
      vendorOpen[v] = (vendorOpen[v] || 0) + Math.abs(Number(t.amount || 0));
    }
    const topVendors = Object.entries(vendorOpen).sort((a, b) => b[1] - a[1]).slice(0, 5);
    for (let i = 0; i < topVendors.length; i++) {
      kpis.push({
        screen: "finance", category: "Top Fournisseurs", kpi_code: `FIN-TOP-VENDOR-${i + 1}`,
        kpi_label: topVendors[i][0].substring(0, 60), value_num: Math.round(topVendors[i][1]), unit: "FCFA",
        target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
      });
    }
  }

  // Budget execution KPIs
  if (budgets.length > 0) {
    const totalBudget = budgets.reduce((s, b) => s + Number(b.total_budget || 0), 0);
    const totalActual = budgets.reduce((s, b) => s + Number(b.actual_amount || 0), 0);
    const execRate = totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0;
    kpis.push({
      screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN-EXEC-RATE",
      kpi_label: "Taux exécution budgétaire global", value_num: execRate, unit: "%",
      target_num: 75, period_year: YEAR, status: kpiStatus(execRate, 75, 50), source: "auto-compute",
    });
    const totalCharges = budgets.reduce((s, b) => s + Number(b.charges || 0), 0);
    const totalInvest = budgets.reduce((s, b) => s + Number(b.investments || 0), 0);
    kpis.push({
      screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN-CHARGES",
      kpi_label: "Total charges exploitation", value_num: Math.round(totalCharges), unit: "FCFA",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
    kpis.push({
      screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN-INVEST",
      kpi_label: "Total investissements", value_num: Math.round(totalInvest), unit: "FCFA",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });

    // Exec per direction
    for (const b of budgets.slice(0, 10)) {
      const dirExec = Number(b.total_budget) > 0 ? Math.round((Number(b.actual_amount || 0) / Number(b.total_budget)) * 100) : 0;
      kpis.push({
        screen: "finance", category: "Exécution par direction", kpi_code: `FIN-DIR-${b.direction.replace(/\s+/g, '_').substring(0, 15)}`,
        kpi_label: `Exécution ${b.direction}`, value_num: dirExec, unit: "%",
        target_num: 75, period_year: YEAR, status: kpiStatus(dirExec, 75, 50), source: "auto-compute",
      });
    }
  }

  // OHADA Financial Ratios from governance_ratios
  const ohadaMapping = [
    { code: "FIN-CHARGES-EXPLOIT", label: "Part charges exploitation / produits", ratioCode: "charges_exploitation_produits", target: 80, inverse: true },
    { code: "FIN-EBE", label: "Marge brute exploitation (EBE/CA)", ratioCode: "ebe_ca", target: 15, inverse: false },
    { code: "FIN-RENTABILITE", label: "Rentabilité financière", ratioCode: "rentabilite_financiere", target: 5, inverse: false },
    { code: "FIN-CHARGES-FIN-EBE", label: "Charges financières / EBE", ratioCode: "charges_fin_ebe", target: 30, inverse: true },
    { code: "FIN-REMBOURS", label: "Capacité de remboursement", ratioCode: "capacite_remboursement", target: 3, inverse: true },
    { code: "FIN-COUV-DETTE", label: "Taux couverture dette", ratioCode: "couverture_dette", target: 100, inverse: false },
    { code: "FIN-INDEPENDANCE", label: "Ratio indépendance financière", ratioCode: "independance_financiere", target: 50, inverse: false },
    { code: "FIN-ENDETTEMENT", label: "Capacité d'endettement", ratioCode: "capacite_endettement", target: 50, inverse: false },
  ];

  for (const m of ohadaMapping) {
    const ratio = allRatios.find(r => r.code === m.ratioCode);
    const val = ratio?.current_value ?? null;
    const target = ratio?.target_value ?? m.target;
    let status = "neutral";
    if (val != null) {
      if (m.inverse) {
        status = val <= target ? "green" : val <= target * 1.3 ? "orange" : "red";
      } else {
        status = val >= target ? "green" : val >= target * 0.7 ? "orange" : "red";
      }
    }
    kpis.push({
      screen: "finance", category: "Endettement", kpi_code: m.code,
      kpi_label: m.label, value_num: val, unit: "%",
      target_num: target, period_year: YEAR, status, source: "auto-compute",
    });
  }

  // Ressources spécifiques KPIs
  const resMapping = [
    { code: "FIN-REVENUS-BACKBONE", label: "Revenus Backbone", ratioCode: "revenus_backbone" },
  ];
  for (const m of resMapping) {
    const ratio = allRatios.find(r => r.code === m.ratioCode);
    kpis.push({
      screen: "finance", category: "Ressources spécifiques", kpi_code: m.code,
      kpi_label: m.label, value_num: ratio?.current_value ?? null, unit: "FCFA",
      target_num: ratio?.target_value ?? null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  return kpis;
}

// ═══════════════ Gouvernance KPIs ═══════════════
async function computeGouvernance(supabase: ReturnType<typeof createClient>): Promise<KpiRow[]> {
  const kpis: KpiRow[] = [];
  const [{ data: calData }, { data: ratios }] = await Promise.all([
    supabase.from("governance_calendar").select("*"),
    supabase.from("governance_ratios").select("*"),
  ]);
  const events = calData ?? [];

  if (events.length > 0) {
    // Nombre de réunions CA
    const caReunions = events.filter(e => e.event_type === "reunion_ca" || e.title?.toLowerCase().includes("conseil d'administration"));
    kpis.push({
      screen: "gouvernance", category: "Reporting", kpi_code: "GOV-REUNIONS-CA",
      kpi_label: "Réunions CA tenues", value_num: caReunions.filter(e => e.status === "completed").length, unit: "",
      target_num: 4, period_year: YEAR, status: kpiStatus(caReunions.filter(e => e.status === "completed").length, 4, 2), source: "auto-compute",
    });

    // AG avant 30 juin
    const agEvents = events.filter(e => e.event_type === "ag" || e.title?.toLowerCase().includes("assemblée générale"));
    const agCompleted = agEvents.find(e => e.status === "completed" && e.completed_date);
    const agOnTime = agCompleted ? new Date(agCompleted.completed_date!).getMonth() < 6 : false;
    kpis.push({
      screen: "gouvernance", category: "Reporting", kpi_code: "GOV-AG-DATE",
      kpi_label: "AG tenue avant le 30 juin", value_num: agOnTime ? 1 : 0, unit: "",
      value_text: agCompleted?.completed_date || "Non tenue",
      target_text: `${YEAR}-06-30`,
      target_num: 1, period_year: YEAR, status: agOnTime ? "green" : (agCompleted ? "orange" : "red"), source: "auto-compute",
    });

    // 9 deadline KPIs
    const deadlineTypes = [
      { code: "GOV-DL-ETATS-FIN", label: "Transmission états financiers", types: ["etats_financiers", "transmission_etats_financiers"] },
      { code: "GOV-DL-BUDGET", label: "Transmission budget prévisionnel", types: ["budget", "budget_previsionnel"] },
      { code: "GOV-DL-RAP-TRIM-Q1", label: "Rapport trimestriel T1", types: ["rapport_trimestriel_q1"] },
      { code: "GOV-DL-RAP-TRIM-Q2", label: "Rapport trimestriel T2", types: ["rapport_trimestriel_q2"] },
      { code: "GOV-DL-RAP-TRIM-Q3", label: "Rapport trimestriel T3", types: ["rapport_trimestriel_q3"] },
      { code: "GOV-DL-RAP-TRIM-Q4", label: "Rapport trimestriel T4", types: ["rapport_trimestriel_q4"] },
      { code: "GOV-DL-RAP-ACTIVITE", label: "Rapport d'activité annuel", types: ["rapport_activite", "rapport_annuel"] },
      { code: "GOV-DL-COMMISSAIRES", label: "Rapport des commissaires aux comptes", types: ["rapport_commissaires", "commissaires_comptes"] },
      { code: "GOV-DL-PLAN-STRAT", label: "Plan stratégique", types: ["plan_strategique"] },
    ];

    for (const dl of deadlineTypes) {
      const matching = events.find(e => dl.types.includes(e.event_type) || dl.types.some(t => e.title?.toLowerCase().includes(t.replace(/_/g, " "))));
      if (matching) {
        const isCompleted = matching.status === "completed";
        const isLate = isCompleted && matching.completed_date && matching.due_date
          ? new Date(matching.completed_date) > new Date(matching.due_date)
          : !isCompleted && new Date(matching.due_date) < new Date();
        kpis.push({
          screen: "gouvernance", category: "Délais réglementaires", kpi_code: dl.code,
          kpi_label: dl.label, value_num: isCompleted ? 1 : 0, unit: "date",
          value_text: matching.completed_date || null,
          target_text: matching.due_date,
          target_num: 1, period_year: YEAR,
          status: isCompleted ? (isLate ? "orange" : "green") : (isLate ? "red" : "neutral"),
          source: "auto-compute",
        });
      }
    }
  }

  // Governance ratios
  if (ratios && ratios.length > 0) {
    for (const r of ratios) {
      kpis.push({
        screen: "gouvernance", category: "Ratios", kpi_code: `GOV-RATIO-${r.code}`,
        kpi_label: r.name, value_num: r.current_value, unit: "%",
        target_num: r.target_value, period_year: r.year || YEAR,
        status: r.status === "compliant" ? "green" : r.status === "warning" ? "orange" : "red",
        source: "auto-compute",
      });
    }
  }

  // NEW: Éthique & Corruption KPIs
  kpis.push({
    screen: "gouvernance", category: "Éthique", kpi_code: "GOV-SENSIBILISATION",
    kpi_label: "Proportion sensibilisés anti-corruption", value_num: null, unit: "%",
    target_num: 100, period_year: YEAR, status: "neutral", source: "auto-compute",
  });
  kpis.push({
    screen: "gouvernance", category: "Éthique", kpi_code: "GOV-FORMES",
    kpi_label: "Proportion formés anti-corruption", value_num: null, unit: "%",
    target_num: 80, period_year: YEAR, status: "neutral", source: "auto-compute",
  });
  kpis.push({
    screen: "gouvernance", category: "Éthique", kpi_code: "GOV-SANCTIONS",
    kpi_label: "Personnes sanctionnées", value_num: 0, unit: "",
    target_num: 0, period_year: YEAR, status: "green", source: "auto-compute",
  });

  // NEW: Marchés conformes
  kpis.push({
    screen: "gouvernance", category: "Marchés", kpi_code: "GOV-MARCHES-CONFORMES",
    kpi_label: "Taux marchés conformes Code MP", value_num: null, unit: "%",
    target_num: 100, period_year: YEAR, status: "neutral", source: "auto-compute",
  });

  return kpis;

    // NEW: Variance coût (BAC - AC)
    const totalVarianceCout = projects.reduce((s, p) => {
      const budget = Number(p.budget || 0);
      const consumed = Number(p.budget_consumed || 0);
      return s + (budget - consumed);
    }, 0);
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-VARIANCE-COUT",
      kpi_label: "Écart budgétaire projets (BAC-AC)", value_num: Math.round(totalVarianceCout), unit: "FCFA",
      target_num: null, period_year: YEAR, status: totalVarianceCout >= 0 ? "green" : "red", source: "auto-compute",
    });

    // NEW: Variance délai — projets dont end_date < today et pas terminés
    const today = new Date();
    const projetsEnRetardDelai = projects.filter(p => {
      if (p.status === "termine" || p.status === "annule") return false;
      return p.end_date && new Date(p.end_date) < today;
    }).length;
    const varianceDelaiRate = projects.length > 0 ? Math.round((projetsEnRetardDelai / projects.length) * 100) : 0;
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-VARIANCE-DELAI",
      kpi_label: "Taux projets en dépassement délai", value_num: varianceDelaiRate, unit: "%",
      target_num: 10, period_year: YEAR, status: kpiStatus(varianceDelaiRate, 10, 25, true), source: "auto-compute",
    });

    // NEW: Taux avancement jalons
    const { data: milestonesData } = await supabase.from("project_milestones").select("status");
    const milestones = milestonesData ?? [];
    if (milestones.length > 0) {
      const completedMilestones = milestones.filter(m => m.status === "done" || m.status === "completed").length;
      const jalonsRate = Math.round((completedMilestones / milestones.length) * 100);
      kpis.push({
        screen: "operationnel", category: "Projets", kpi_code: "OPE-JALONS",
        kpi_label: "Taux achèvement jalons", value_num: jalonsRate, unit: "%",
        target_num: 80, period_year: YEAR, status: kpiStatus(jalonsRate, 80, 50), source: "auto-compute",
      });
    }

    // NEW: Placeholders livrables
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-LIVRABLES-CONFORMES",
      kpi_label: "Taux conformité livrables", value_num: null, unit: "%",
      target_num: 95, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-LIVRABLES-ACHEVES",
      kpi_label: "Taux achèvement livrables", value_num: null, unit: "%",
      target_num: 90, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

// ═══════════════ Projets / Risque KPIs ═══════════════
async function computeProjectsAndRisk(supabase: ReturnType<typeof createClient>): Promise<KpiRow[]> {
  const kpis: KpiRow[] = [];
  const [{ data: projData }, { data: incData }] = await Promise.all([
    supabase.from("projects").select("*"),
    supabase.from("risk_incidents").select("*").eq("year", YEAR),
  ]);
  const projects = projData ?? [];
  const incidents = incData ?? [];

  if (projects.length > 0) {
    const interrupted = projects.filter(p => p.status === "interrompu" || p.status === "suspendu").length;
    kpis.push({
      screen: "risque", category: "Stratégique", kpi_code: "RIS-PROJ-INTERROMPUS",
      kpi_label: "Projets interrompus/suspendus", value_num: interrupted, unit: "",
      target_num: 0, period_year: YEAR, status: interrupted > 0 ? "red" : "green", source: "auto-compute",
    });

    const enRetard = projects.filter(p => p.status === "en_retard").length;
    const delayRate = projects.length > 0 ? Math.round((enRetard / projects.length) * 100) : 0;
    kpis.push({
      screen: "risque", category: "Stratégique", kpi_code: "RIS-PROJ-DELAY-RATE",
      kpi_label: "Taux projets en retard", value_num: delayRate, unit: "%",
      target_num: 15, period_year: YEAR, status: kpiStatus(delayRate, 15, 30, true), source: "auto-compute",
    });

    const overBudget = projects.filter(p => p.budget && p.budget_consumed && Number(p.budget_consumed) > Number(p.budget)).length;
    const overBudgetRate = projects.length > 0 ? Math.round((overBudget / projects.length) * 100) : 0;
    kpis.push({
      screen: "risque", category: "Financier", kpi_code: "RIS-BUDGET-OVERRUN",
      kpi_label: "Taux dépassement budgétaire", value_num: overBudgetRate, unit: "%",
      target_num: 10, period_year: YEAR, status: kpiStatus(overBudgetRate, 10, 25, true), source: "auto-compute",
    });

    // Operational KPIs
    const totalBudget = projects.reduce((s, p) => s + Number(p.budget || 0), 0);
    const totalConsumed = projects.reduce((s, p) => s + Number(p.budget_consumed || 0), 0);
    const avgProgress = projects.length > 0 ? Math.round(projects.reduce((s, p) => s + Number(p.progress || 0), 0) / projects.length) : 0;

    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-PROJ-TOTAL",
      kpi_label: "Projets actifs", value_num: projects.filter(p => p.status === "en_cours").length, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-PROJ-AVG-PROGRESS",
      kpi_label: "Avancement moyen projets", value_num: avgProgress, unit: "%",
      target_num: 50, period_year: YEAR, status: kpiStatus(avgProgress, 50, 30), source: "auto-compute",
    });
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-PROJ-BUDGET-EXEC",
      kpi_label: "Exécution budget projets", value_num: totalBudget > 0 ? Math.round((totalConsumed / totalBudget) * 100) : 0, unit: "%",
      target_num: 75, period_year: YEAR, status: kpiStatus(totalBudget > 0 ? Math.round((totalConsumed / totalBudget) * 100) : 0, 75, 50), source: "auto-compute",
    });
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-PROJ-RETARD",
      kpi_label: "Projets en retard", value_num: enRetard, unit: "",
      target_num: 0, period_year: YEAR, status: enRetard > 2 ? "red" : enRetard > 0 ? "orange" : "green", source: "auto-compute",
    });

    // CDC #29: Taux exécution budgétaire paiements (Payé/Engagé)
    const totalEngaged = projects.reduce((s, p) => s + Number(p.budget || 0), 0);
    const totalPaid = projects.reduce((s, p) => s + Number(p.budget_consumed || 0), 0);
    const paiementRate = totalEngaged > 0 ? Math.round((totalPaid / totalEngaged) * 100) : 0;
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-EXEC-PAIEMENTS",
      kpi_label: "Taux exécution budgétaire (paiements)", value_num: paiementRate, unit: "%",
      target_num: 75, period_year: YEAR, status: kpiStatus(paiementRate, 75, 50), source: "auto-compute",
    });

    // CDC #30: Consommation budgétaire pluriannuel (placeholder)
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-CONSO-PLURIANNUEL",
      kpi_label: "Consommation budgétaire pluriannuelle", value_num: null, unit: "%",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });

    // CDC #35: Changements de scope approuvés (placeholder)
    kpis.push({
      screen: "operationnel", category: "Projets", kpi_code: "OPE-CHANGEMENTS-SCOPE",
      kpi_label: "Taux changements scope approuvés", value_num: null, unit: "%",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  // Infrastructure KPIs
  const [{ data: backboneData }, { data: coverageData }] = await Promise.all([
    supabase.from("geo_backbone_segments").select("distance_km, operateur, status"),
    supabase.from("geo_coverage_zones").select("id, population"),
  ]);
  const segments = backboneData ?? [];
  if (segments.length > 0) {
    const totalKm = segments.reduce((s, seg) => s + Number(seg.distance_km || 0), 0);
    kpis.push({
      screen: "operationnel", category: "Infrastructure", kpi_code: "OPE-BACKBONE-KM",
      kpi_label: "Linéaires backbone (km)", value_num: Math.round(totalKm), unit: "km",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
    const opCounts: Record<string, number> = {};
    for (const seg of segments) {
      const op = seg.operateur || "ANSUT";
      opCounts[op] = (opCounts[op] || 0) + Number(seg.distance_km || 0);
    }
    for (const [op, km] of Object.entries(opCounts)) {
      kpis.push({
        screen: "operationnel", category: "Infrastructure", kpi_code: `OPE-BB-${op.replace(/\s+/g, '_').substring(0, 15)}`,
        kpi_label: `Backbone ${op}`, value_num: Math.round(km), unit: "km",
        target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
      });
    }

    // CDC #19: Respect SLA avec opérateurs (placeholder — needs operator SLA data)
    kpis.push({
      screen: "operationnel", category: "Relations Opérateurs", kpi_code: "OPE-SLA-OPERATEURS",
      kpi_label: "Respect SLA avec opérateurs", value_num: null, unit: "%",
      target_num: 95, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
  }

  const zones = coverageData ?? [];
  if (zones.length > 0) {
    kpis.push({
      screen: "operationnel", category: "Accès TICs", kpi_code: "OPE-LOCALITES",
      kpi_label: "Localités couvertes", value_num: zones.length, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
    const totalPop = zones.reduce((s, z) => s + Number(z.population || 0), 0);
    if (totalPop > 0) {
      kpis.push({
        screen: "operationnel", category: "Accès TICs", kpi_code: "OPE-BENEFICIAIRES",
        kpi_label: "Population bénéficiaire", value_num: totalPop, unit: "",
        target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
      });
    }
  }

  // NEW: Risk incidents KPIs
  if (incidents.length > 0) {
    // RNHD incidents
    const rnhd = incidents.filter(i => i.category === "rnhd");
    const rnhdResolved = rnhd.filter(i => i.status === "resolved");
    const rnhdResRate = rnhd.length > 0 ? Math.round((rnhdResolved.length / rnhd.length) * 100) : 100;
    kpis.push({
      screen: "risque", category: "Opérationnel", kpi_code: "RIS-INCIDENTS-RNHD",
      kpi_label: "Taux résolution incidents RNHD", value_num: rnhdResRate, unit: "%",
      target_num: 95, period_year: YEAR, status: kpiStatus(rnhdResRate, 95, 75), source: "auto-compute",
    });

    const rnhdOverdue = rnhd.filter(i => {
      if (i.status === "resolved" && i.resolved_at && i.opened_at) {
        const hours = (new Date(i.resolved_at).getTime() - new Date(i.opened_at).getTime()) / 3600000;
        return hours > Number(i.resolution_target_hours || 48);
      }
      if (i.status === "open" && i.opened_at) {
        const hours = (Date.now() - new Date(i.opened_at).getTime()) / 3600000;
        return hours > Number(i.resolution_target_hours || 48);
      }
      return false;
    }).length;
    kpis.push({
      screen: "risque", category: "Opérationnel", kpi_code: "RIS-INCIDENTS-NON-RESOLUS",
      kpi_label: "Incidents non résolus dans délais", value_num: rnhdOverdue, unit: "",
      target_num: 0, period_year: YEAR, status: rnhdOverdue > 0 ? "red" : "green", source: "auto-compute",
    });

    // Technologique
    const techIncidents = incidents.filter(i => i.category === "technologique");
    const intrusions = techIncidents.length;
    kpis.push({
      screen: "risque", category: "Technologique", kpi_code: "RIS-INTRUSIONS",
      kpi_label: "Tentatives d'intrusion détectées", value_num: intrusions, unit: "",
      target_num: null, period_year: YEAR, status: intrusions > 5 ? "red" : intrusions > 2 ? "orange" : "green", source: "auto-compute",
    });

    const techResolved = techIncidents.filter(i => i.status === "resolved").length;
    const techResRate = techIncidents.length > 0 ? Math.round((techResolved / techIncidents.length) * 100) : 100;
    kpis.push({
      screen: "risque", category: "Technologique", kpi_code: "RIS-INTRUSION-RATE",
      kpi_label: "Taux résolution incidents techno", value_num: techResRate, unit: "%",
      target_num: 100, period_year: YEAR, status: kpiStatus(techResRate, 95, 80), source: "auto-compute",
    });

    // Critical incidents overall
    const critical = incidents.filter(i => i.severity === "high");
    const critResolved = critical.filter(i => i.status === "resolved").length;
    const critRate = critical.length > 0 ? Math.round((critResolved / critical.length) * 100) : 100;
    kpis.push({
      screen: "risque", category: "Technologique", kpi_code: "RIS-RESOLUTION-CRITIQUE",
      kpi_label: "Résolution incidents critiques", value_num: critRate, unit: "%",
      target_num: 100, period_year: YEAR, status: kpiStatus(critRate, 95, 80), source: "auto-compute",
    });

    // Assurance
    const assurance = incidents.filter(i => i.category === "assurance" && i.status === "open").length;
    kpis.push({
      screen: "risque", category: "Assurance", kpi_code: "RIS-ASSURANCE",
      kpi_label: "Actifs non couverts (incidents)", value_num: assurance, unit: "",
      target_num: 0, period_year: YEAR, status: assurance > 0 ? "red" : "green", source: "auto-compute",
    });
  }

  // Placeholder KPIs for missing data sources
  kpis.push({
    screen: "risque", category: "Gouvernance RH", kpi_code: "RIS-POSTES-VACANTS",
    kpi_label: "Postes clés vacants", value_num: null, unit: "",
    target_num: 0, period_year: YEAR, status: "neutral", source: "auto-compute",
  });
  // CDC Risque #08: Temps de vacance postes clés
  kpis.push({
    screen: "risque", category: "Gouvernance RH", kpi_code: "RIS-VACANCE-POSTES",
    kpi_label: "Temps vacance postes clés (semaines)", value_num: null, unit: "semaines",
    target_num: 4, period_year: YEAR, status: "neutral", source: "auto-compute",
  });
  kpis.push({
    screen: "risque", category: "Technologique", kpi_code: "RIS-INDISPONIBILITE",
    kpi_label: "Indisponibilité applis critiques (h)", value_num: null, unit: "h",
    target_num: 0, period_year: YEAR, status: "neutral", source: "auto-compute",
  });
  kpis.push({
    screen: "risque", category: "Stratégique", kpi_code: "RIS-PLANS-NON-MIS",
    kpi_label: "Plans d'actions non mis en œuvre", value_num: null, unit: "",
    target_num: 0, period_year: YEAR, status: "neutral", source: "auto-compute",
  });

  // NEW: Taux remboursement dettes fiscales (CDC exigence 99%)
  const { data: dettesRatio } = await supabase.from("governance_ratios").select("*").eq("code", "dettes_fiscales").limit(1);
  const detteVal = dettesRatio?.[0]?.current_value ?? null;
  const detteTarget = dettesRatio?.[0]?.target_value ?? 99;
  kpis.push({
    screen: "risque", category: "Financier", kpi_code: "RIS-DETTES-FISCALES",
    kpi_label: "Taux remboursement dettes fiscales", value_num: detteVal, unit: "%",
    target_num: detteTarget, period_year: YEAR,
    status: detteVal != null ? kpiStatus(detteVal, detteTarget * 0.95, detteTarget * 0.8) : "neutral",
    source: "auto-compute",
  });

  // NEW: DMR, Défauts techniques, Disponibilité services (placeholders)
  kpis.push({
    screen: "operationnel", category: "Performance", kpi_code: "OPE-DMR",
    kpi_label: "Taux respect DMR", value_num: null, unit: "%",
    target_num: 95, period_year: YEAR, status: "neutral", source: "auto-compute",
  });
  kpis.push({
    screen: "operationnel", category: "Performance", kpi_code: "OPE-DEFAUTS-TECH",
    kpi_label: "Taux défauts techniques", value_num: null, unit: "%",
    target_num: 2, period_year: YEAR, status: "neutral", source: "auto-compute",
  });
  kpis.push({
    screen: "operationnel", category: "Performance", kpi_code: "OPE-DISPONIBILITE",
    kpi_label: "Taux disponibilité services", value_num: null, unit: "%",
    target_num: 99, period_year: YEAR, status: "neutral", source: "auto-compute",
  });

  return kpis;
}

// ═══════════════ Opérationnel KPIs (from operational_indicators table) ═══════════════
async function computeOperationnel(supabase: ReturnType<typeof createClient>): Promise<KpiRow[]> {
  const kpis: KpiRow[] = [];
  const { data } = await supabase.from("operational_indicators").select("*").eq("year", YEAR);
  const indicators = data ?? [];

  for (const ind of indicators) {
    let status = "neutral";
    if (ind.value_num != null && ind.target_num != null) {
      // Points de coupure: lower is better
      if (ind.code === "OPE-POINTS-COUPURE") {
        status = kpiStatus(Number(ind.value_num), Number(ind.target_num), Number(ind.target_num) * 2, true);
      } else if (ind.unit === "%") {
        status = kpiStatus(Number(ind.value_num), Number(ind.target_num) * 0.8, Number(ind.target_num) * 0.5);
      } else {
        const ratio = Number(ind.value_num) / Number(ind.target_num);
        status = ratio >= 0.8 ? "green" : ratio >= 0.5 ? "orange" : "red";
      }
    }

    kpis.push({
      screen: "operationnel", category: ind.category === "infrastructure_fo" ? "Infrastructure FO"
        : ind.category === "service_universel" ? "Service Universel"
        : ind.category === "smart_city" ? "Smart City"
        : ind.category === "relations_operateurs" ? "Relations Opérateurs"
        : "Autre",
      kpi_code: ind.code,
      kpi_label: ind.label,
      value_num: ind.value_num,
      unit: ind.unit || "",
      target_num: ind.target_num,
      period_year: YEAR,
      status,
      source: "auto-compute",
    });
  }

  return kpis;
}

// ═══════════════ PTA KPIs ═══════════════
async function computePTA(supabase: ReturnType<typeof createClient>): Promise<KpiRow[]> {
  const kpis: KpiRow[] = [];
  const [{ data: objData }, { data: opeData }] = await Promise.all([
    supabase.from("pta_objectives").select("*").eq("year", YEAR),
    supabase.from("operational_indicators").select("*").eq("year", YEAR),
  ]);
  const objectives = objData ?? [];
  const opeIndicators = opeData ?? [];

  if (objectives.length > 0) {
    const totalBudget = objectives.reduce((s, o) => s + Number(o.budget_allocated || 0), 0);
    const totalConsumed = objectives.reduce((s, o) => s + Number(o.budget_consumed || 0), 0);
    const execRate = totalBudget > 0 ? Math.round((totalConsumed / totalBudget) * 100) : 0;

    kpis.push({
      screen: "pta", category: "Synthèse", kpi_code: "PTA-OBJ-TOTAL",
      kpi_label: "Objectifs PTA", value_num: objectives.length, unit: "",
      target_num: null, period_year: YEAR, status: "neutral", source: "auto-compute",
    });
    kpis.push({
      screen: "pta", category: "Finance", kpi_code: "PTA-EXEC-BUDGET",
      kpi_label: "Taux exécution budgétaire PTA", value_num: execRate, unit: "%",
      target_num: 75, period_year: YEAR, status: kpiStatus(execRate, 75, 50), source: "auto-compute",
    });

    // Progress by axis
    const axisGroups: Record<string, { count: number; progress: number }> = {};
    for (const o of objectives) {
      const axis = o.strategic_axis || "Autre";
      if (!axisGroups[axis]) axisGroups[axis] = { count: 0, progress: 0 };
      axisGroups[axis].count++;
      axisGroups[axis].progress += Number(o.current_value || 0);
    }
    for (const [axis, g] of Object.entries(axisGroups)) {
      const avgProg = Math.round(g.progress / g.count);
      kpis.push({
        screen: "pta", category: "Axes stratégiques", kpi_code: `PTA-AXE-${axis.replace(/\s+/g, '_').substring(0, 20)}`,
        kpi_label: `Progression ${axis}`, value_num: avgProg, unit: "%",
        target_num: 100, period_year: YEAR, status: kpiStatus(avgProg, 70, 40), source: "auto-compute",
      });
    }
  }

  // NEW: PTA-specific KPIs from operational_indicators
  const ptaMapping = [
    { opeCode: "OPE-FO-ALLUME", ptaCode: "PTA-FO-ALLUME", label: "Linéaire FO allumé" },
    { opeCode: "OPE-PROCEDURES-DEMAT", ptaCode: "PTA-PROCEDURES-DEMAT", label: "Procédures dématérialisées" },
    { opeCode: "OPE-SMART-CITY-PROJ", ptaCode: "PTA-SMART-CITY", label: "Projets Smart City" },
    { opeCode: "OPE-PERSONNES-FORMEES", ptaCode: "PTA-FORMES-INNOVATION", label: "Personnes formées innovation" },
    { opeCode: "OPE-ESERVICES", ptaCode: "PTA-ESERVICES", label: "e-Services déployés" },
  ];
  for (const m of ptaMapping) {
    const ind = opeIndicators.find(i => i.code === m.opeCode);
    if (ind) {
      const ratio = ind.value_num != null && ind.target_num ? Number(ind.value_num) / Number(ind.target_num) : 0;
      kpis.push({
        screen: "pta", category: "Réalisations", kpi_code: m.ptaCode,
        kpi_label: m.label, value_num: ind.value_num, unit: ind.unit || "",
        target_num: ind.target_num, period_year: YEAR,
        status: ratio >= 0.8 ? "green" : ratio >= 0.5 ? "orange" : "red",
        source: "auto-compute",
      });
    }
  }

  return kpis;
}

// ═══════════════ Main Handler ═══════════════
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Run all computations in parallel
    const [p2pKpis, rhKpis, finKpis, govKpis, projKpis, ptaKpis, opeKpis] = await Promise.all([
      computeP2P(supabase),
      computeRH(supabase),
      computeFinance(supabase),
      computeGouvernance(supabase),
      computeProjectsAndRisk(supabase),
      computePTA(supabase),
      computeOperationnel(supabase),
    ]);

    const kpis = [...p2pKpis, ...rhKpis, ...finKpis, ...govKpis, ...projKpis, ...ptaKpis, ...opeKpis];

    // Upsert all KPIs
    let upserted = 0;
    const errors: string[] = [];

    for (const kpi of kpis) {
      const { error } = await supabase.from("kpi_values").upsert(
        { ...kpi, period_month: null, direction: null, updated_at: new Date().toISOString() },
        { onConflict: "kpi_code,period_year,period_month,direction" }
      );
      if (error) {
        if (errors.length < 10) errors.push(`${kpi.kpi_code}: ${error.message}`);
      } else {
        upserted++;
      }
    }

    return jsonRes({
      result: {
        message: `${upserted}/${kpis.length} KPIs calculés et mis à jour`,
        upserted,
        total: kpis.length,
        breakdown: {
          p2p: p2pKpis.length,
          rh: rhKpis.length,
          finance: finKpis.length,
          gouvernance: govKpis.length,
          projets_risque: projKpis.length,
          pta: ptaKpis.length,
          operationnel: opeKpis.length,
        },
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  } catch (e) {
    console.error("compute-kpis error:", e);
    return jsonRes({ error: { code: "INTERNAL", message: (e as Error).message } }, 500);
  }
});
