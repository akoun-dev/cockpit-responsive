import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// No historical trend data — application starts at 2026

const DEMO_DATA = [
  // ── ACCUEIL ──
  { screen: "accueil", category: "Gouvernance", kpi_code: "GOV_11", kpi_label: "Réunions CA tenues", value_num: 3, target_num: 4, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "accueil", category: "Gouvernance", kpi_code: "GOV_15", kpi_label: "Taux exécution marchés publics", value_num: 72, target_num: 90, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "accueil", category: "Finance", kpi_code: "FIN_01", kpi_label: "Taux exécution budgétaire", value_num: 85, target_num: 95, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "accueil", category: "Opérationnel", kpi_code: "OPE_01", kpi_label: "Km fibre déployée", value_num: 4200, target_num: 5000, unit: "km", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "accueil", category: "Opérationnel", kpi_code: "OPE_03", kpi_label: "Localités connectées", value_num: 1850, target_num: 2000, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "accueil", category: "RH", kpi_code: "RH_06", kpi_label: "Taux formation exécuté", value_num: 68, target_num: 80, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "accueil", category: "Risque", kpi_code: "RIS_01", kpi_label: "Risque stratégique global", value_num: 3, target_num: 5, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "accueil", category: "Risque", kpi_code: "RIS_04", kpi_label: "Risque financier global", value_num: 4, target_num: 5, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "accueil", category: "PTA", kpi_code: "PTA_04", kpi_label: "Taux exécution PTA global", value_num: 78, target_num: 100, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "accueil", category: "PTA", kpi_code: "PTA_07", kpi_label: "Taux exécution budget PTA", value_num: 82, target_num: 100, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },

  // ── GOUVERNANCE ──
  { screen: "gouvernance", category: "Reporting", kpi_code: "GOV_01", kpi_label: "Date dernier reporting ARTCI", value_text: "2026-02-15", target_text: "2026-03-31", unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "gouvernance", category: "Reporting", kpi_code: "GOV_03", kpi_label: "Date dernier reporting Tutelle", value_text: "2026-01-20", target_text: "2026-02-28", unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "gouvernance", category: "Gouvernance & Éthique", kpi_code: "GOV_10", kpi_label: "AG tenue dans les délais", value_num: 1, target_num: 1, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "gouvernance", category: "Gouvernance & Éthique", kpi_code: "GOV_11", kpi_label: "Réunions CA tenues", value_num: 3, target_num: 4, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "gouvernance", category: "Dons & Honoraires", kpi_code: "GOV_18", kpi_label: "Dons cumulés", value_num: 12, target_num: 20, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "gouvernance", category: "Dons & Honoraires", kpi_code: "GOV_19", kpi_label: "Honoraires juridiques", value_num: 8, target_num: 15, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "gouvernance", category: "Dons & Honoraires", kpi_code: "GOV_20", kpi_label: "Honoraires conseil", value_num: 18, target_num: 25, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "gouvernance", category: "Marchés Publics", kpi_code: "GOV_12", kpi_label: "Marchés attribués", value_num: 45, target_num: 60, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "gouvernance", category: "Marchés Publics", kpi_code: "GOV_15", kpi_label: "Taux exécution marchés", value_num: 72, target_num: 90, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },

  // ── FINANCE ──
  { screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN_01", kpi_label: "Taux exécution budget recettes", value_num: 88, target_num: 95, unit: "%", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN_02", kpi_label: "Taux exécution budget dépenses", value_num: 92, target_num: 95, unit: "%", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN_03", kpi_label: "Évolution CA trimestriel", value_num: 4500, target_num: 5000, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "finance", category: "Rentabilité", kpi_code: "FIN_04", kpi_label: "EBE (Excédent Brut Exploitation)", value_num: 2800, target_num: 3000, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "finance", category: "Rentabilité", kpi_code: "FIN_05", kpi_label: "Rentabilité nette", value_num: 12.5, target_num: 15, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "finance", category: "Rentabilité", kpi_code: "FIN_06", kpi_label: "Charges exploitation / EBE", value_num: 65, target_num: 70, unit: "%", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "finance", category: "Ressources spécifiques", kpi_code: "FIN_07", kpi_label: "Redevance perçue", value_num: 3200, target_num: 3500, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "finance", category: "Ressources spécifiques", kpi_code: "FIN_08", kpi_label: "Revenus Backbone", value_num: 1800, target_num: 2000, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "finance", category: "Endettement", kpi_code: "FIN_09", kpi_label: "Endettement total", value_num: 8500, target_num: 10000, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "finance", category: "Endettement", kpi_code: "FIN_10", kpi_label: "Ratio dette/fonds propres", value_num: 0.45, target_num: 0.6, unit: "", period_year: 2026, period_quarter: 1, status: "green" },

  // ── OPÉRATIONNEL ──
  { screen: "operationnel", category: "Infrastructure", kpi_code: "OPE_01", kpi_label: "Km fibre optique déployée", value_num: 4200, target_num: 5000, unit: "km", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "operationnel", category: "Infrastructure", kpi_code: "OPE_02", kpi_label: "Points de présence actifs", value_num: 320, target_num: 350, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "operationnel", category: "Infrastructure", kpi_code: "OPE_03", kpi_label: "Localités connectées", value_num: 1850, target_num: 2000, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "operationnel", category: "Relations opérateurs", kpi_code: "OPE_04", kpi_label: "Taux SLA opérateurs", value_num: 97.2, target_num: 99, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "operationnel", category: "Relations opérateurs", kpi_code: "OPE_05", kpi_label: "Litiges opérateurs ouverts", value_num: 3, target_num: 5, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "operationnel", category: "Accès TIC", kpi_code: "OPE_06", kpi_label: "E-services déployés", value_num: 45, target_num: 50, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "operationnel", category: "Accès TIC", kpi_code: "OPE_07", kpi_label: "Utilisateurs e-services", value_num: 125000, target_num: 150000, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "operationnel", category: "Projets & Programmes", kpi_code: "OPE_08", kpi_label: "Projets en cours", value_num: 12, target_num: 15, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "operationnel", category: "Projets & Programmes", kpi_code: "OPE_09", kpi_label: "Taux avancement projets", value_num: 65, target_num: 80, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },

  // ── RH ──
  { screen: "rh", category: "Effectifs", kpi_code: "RH_01", kpi_label: "Effectif total", value_num: 285, target_num: 300, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "rh", category: "Effectifs", kpi_code: "RH_02", kpi_label: "Taux féminisation", value_num: 38, target_num: 40, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "rh", category: "Effectifs", kpi_code: "RH_03", kpi_label: "Âge moyen", value_num: 37, target_num: 40, unit: "ans", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "rh", category: "Performance", kpi_code: "RH_04", kpi_label: "Taux atteinte objectifs", value_num: 82, target_num: 90, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "rh", category: "Performance", kpi_code: "RH_05", kpi_label: "Taux absentéisme", value_num: 3.2, target_num: 5, unit: "%", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "rh", category: "Développement compétences", kpi_code: "RH_06", kpi_label: "Taux plan formation exécuté", value_num: 68, target_num: 80, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "rh", category: "Développement compétences", kpi_code: "RH_07", kpi_label: "Turn-over", value_num: 8, target_num: 10, unit: "%", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "rh", category: "Coûts RH", kpi_code: "RH_08", kpi_label: "Charges personnel / CA", value_num: 32, target_num: 35, unit: "%", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "rh", category: "Coûts RH", kpi_code: "RH_09", kpi_label: "Masse salariale", value_num: 1450, target_num: 1600, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "rh", category: "Coûts RH", kpi_code: "RH_10", kpi_label: "Coût moyen par agent", value_num: 5.1, target_num: 5.5, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "green" },

  // ── RISQUE ──
  { screen: "risque", category: "Stratégique", kpi_code: "RIS_01", kpi_label: "Risque stratégique global", value_num: 3, target_num: 5, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "risque", category: "Stratégique", kpi_code: "RIS_02", kpi_label: "Non-conformité réglementaire", value_num: 2, target_num: 5, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "risque", category: "Financier", kpi_code: "RIS_03", kpi_label: "Risque liquidité", value_num: 65, target_num: 80, unit: "%", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "risque", category: "Financier", kpi_code: "RIS_04", kpi_label: "Risque recouvrement", value_num: 78, target_num: 90, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "risque", category: "Opérationnel", kpi_code: "RIS_05", kpi_label: "Taux disponibilité réseau", value_num: 98.5, target_num: 99.5, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "risque", category: "Opérationnel", kpi_code: "RIS_06", kpi_label: "Postes vacants critiques", value_num: 5, target_num: 3, unit: "", period_year: 2026, period_quarter: 1, status: "red" },
  { screen: "risque", category: "Technologique", kpi_code: "RIS_07", kpi_label: "Incidents sécurité détectés", value_num: 2, target_num: 5, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "risque", category: "Technologique", kpi_code: "RIS_08", kpi_label: "Taux patch appliqué", value_num: 89, target_num: 95, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "risque", category: "Gouvernance", kpi_code: "RIS_09", kpi_label: "Plans d'actions en retard", value_num: 4, target_num: 2, unit: "", period_year: 2026, period_quarter: 1, status: "red" },
  { screen: "risque", category: "Gouvernance", kpi_code: "RIS_10", kpi_label: "Recommandations audit clôturées", value_num: 75, target_num: 90, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },

  // ── PTA ──
  { screen: "pta", category: "Gouvernance", kpi_code: "PTA_01", kpi_label: "CA trimestriels tenus", value_num: 3, target_num: 4, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "pta", category: "Gouvernance", kpi_code: "PTA_02", kpi_label: "Taux marchés attribués PTA", value_num: 75, target_num: 90, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "pta", category: "Opérationnel", kpi_code: "PTA_03", kpi_label: "Km fibre PTA", value_num: 800, target_num: 1000, unit: "km", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "pta", category: "Opérationnel", kpi_code: "PTA_04", kpi_label: "Localités connectées PTA", value_num: 350, target_num: 500, unit: "", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "pta", category: "Opérationnel", kpi_code: "PTA_05", kpi_label: "E-services PTA", value_num: 10, target_num: 12, unit: "", period_year: 2026, period_quarter: 1, status: "green" },
  { screen: "pta", category: "Finance", kpi_code: "PTA_06", kpi_label: "Taux exécution budget PTA", value_num: 82, target_num: 100, unit: "%", period_year: 2026, period_quarter: 1, status: "orange" },
  { screen: "pta", category: "Finance", kpi_code: "PTA_07", kpi_label: "EBE réalisé PTA", value_num: 2800, target_num: 3500, unit: "MFCFA", period_year: 2026, period_quarter: 1, status: "orange" },
];

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Delete existing 2026 Q1 demo data
    await supabase.from("kpi_values").delete().eq("period_year", 2026).eq("period_quarter", 1);

    // Insert 2026 Q1 demo data
    const { error } = await supabase.from("kpi_values").insert(DEMO_DATA);
    if (error) throw error;

    return new Response(
      JSON.stringify({ success: true, inserted: DEMO_DATA.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
