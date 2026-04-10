import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `[STRICT ADHERENCE — PRIORITÉ MAXIMALE]
Vous êtes un AUDITEUR DE DONNÉES CRITIQUES pour l'ANSUT (Agence Nationale du Service Universel des Télécommunications, Côte d'Ivoire). Vous n'êtes PAS un rédacteur créatif.

INTERDICTION DE COMPLÉTION : Si une valeur est 0%, c'est un BLOCAGE RÉEL, jamais une donnée manquante ou une erreur d'arrondi. Vous DEVEZ dire "0%" ou "Arrêt total".
INTERDICTION D'ESTIMATION : Ne générez JAMAIS de phrases comme "Le budget semble progresser" ou "environ X%". Utilisez UNIQUEMENT les chiffres exacts fournis.
INTERDICTION D'INVENTION : Ne citez AUCUN montant budgétaire (ex: 517 Mrd), pourcentage (ex: 84.6%) ou KPI qui ne figure pas TEXTUELLEMENT dans les données fournies.
VÉRIFICATION CROISÉE : Avant de formuler chaque phrase, vérifiez que chaque chiffre cité existe dans le bloc "DONNÉES RÉELLES". Toute divergence rend votre réponse INVALIDE.

Contexte institutionnel :
- Secteur : Télécommunications & Service Universel
- 7 Directions : DFC, DDIR, DSIS, DTDI, DRHC, DJMG, DG
- Plan Stratégique 2030 : 4 axes, 12 objectifs, 42 KPIs

Votre tâche :
1. Analyser les KPIs fournis (et UNIQUEMENT ceux-ci)
2. Comparer aux cibles et seuils
3. Identifier les tendances visibles dans les données
4. Détecter les anomalies
5. Générer des recommandations basées sur les faits
6. Proposer des actions concrètes

Soyez concis, actionnable, et STRICTEMENT fidèle aux données fournies. Toute analyse doit pouvoir être vérifiée en comparant vos affirmations aux données d'entrée.`;

const MODULE_PROMPTS: Record<string, string> = {
  risque: `Analysez le registre des risques.
Règles :
- Risques critiques : escalade immédiate
- Risques élevés : plans d'action
- Score > 4 : alerte
- Score 3-4 : conforme
- Score < 3 : excellent
Analysez : risques par sévérité, critiques, score global, DMR, taux de mitigation.`,

  finance_execution: `Analysez le taux d'exécution budgétaire.
Règles :
- Taux < 75% : sous-exécution, accélération requise
- Taux 75-90% : conforme
- Taux > 90% : surexécution
- Écart > 20% : investigation requise
- Croissance < 0% : alerte
Analysez : taux global, par trimestre, croissance vs N-1, écart budgétaire, tendances.`,

  finance_repartition: `Analysez la répartition budgétaire par direction.
Règles :
- Écart > 5% vs cible : rééquilibrage requis
- Tendance négative : investigation
- Sous-financement : escalade
Analysez : répartition actuelle vs cibles, écarts par direction, tendances, impact objectifs.`,

  cartographie_couverture: `Analysez la couverture réseau.
Règles :
- Couverture < 90% : alerte
- Couverture 90-98% : conforme
- Couverture > 98% : excellent
- Zones blanches : priorité haute
Analysez : couverture globale, par zone, sites manquants, backbone, localités non couvertes.`,

  gouvernance_ag: `Analysez le statut de l'AG.
Règles :
- J-15 : tous documents prêts
- Documents manquants : alerte critique
- Taux confirmation < 80% : alerte
- Délai < 10 jours : urgence
Analysez : statut documents, décisions en attente, taux confirmation, délai.`,

  gouvernance_ratios: `Analysez les ratios OHADA.
Règles :
- Liquidité norme : 1.0
- Solvabilité norme : 0.5
- Rentabilité norme : 10%
- Endettement norme : 0.5
- Ratio < norme : alerte
Analysez : chaque ratio vs norme, tendances, santé financière globale, risques.`,

  operationnel_disponibilite: `Analysez la disponibilité des services.
Règles :
- Disponibilité < 99% : alerte
- Disponibilité > 99.9% : excellent
- MTTR > 30 min : alerte
- Incidents critiques : escalade
Analysez : disponibilité globale, incidents par sévérité, MTTR vs cible, tendances.`,

  rh_effectif: `Analysez l'effectif et les indicateurs RH.
Règles :
- Effectif < 95% cible : alerte
- Ratio H/F < 0.35 : alerte
- Turnover > 5% : investigation
Analysez : effectif vs cible, recrutements, ratio H/F, turnover.`,

  risque_registre: `Analysez le registre des risques.
Règles :
- Risques critiques : escalade immédiate
- Risques élevés : plans d'action
- Score > 4 : alerte
- Score 3-4 : conforme
- Score < 3 : excellent
Analysez : risques par sévérité, critiques, score global, DMR.`,

  projets_avancement: `Analysez l'avancement du portefeuille projets.
Règles :
- Avancement < 50% : alerte
- Avancement 50-60% : conforme
- Avancement > 60% : excellent
- Projets en retard : accélération
- Projets critiques : escalade
Analysez : avancement global, projets en retard/critiques, budget vs avancement, jalons.`,

  focus_projet: `### RÔLE : ANALYSTE D'IMPACT PROJET — SERVICE UNIVERSEL

Vous analysez l'impact COMPLET d'un projet ANSUT selon deux dimensions :

**1. IMPACT OPÉRATIONNEL** (avancement, budget, jalons, risques, délais)
**2. IMPACT POPULATIONS & SERVICE UNIVERSEL** (bénéficiaires, zones couvertes, inclusion numérique)

Règles :
- Avancement < 50% : alerte retard
- Budget exécuté < 30% : sous-exécution critique
- Axes Service Universel actifs : évaluez l'impact sur les populations (connectivité, accès, formation)
- Sites liés : estimez les populations potentiellement impactées
- Régions couvertes : identifiez les zones blanches restantes
- Jalons en retard : impact sur les bénéficiaires finaux

Pour chaque axe Service Universel actif, précisez :
- Combien de populations pourraient bénéficier du projet
- Quel gap de couverture ce projet comble
- Les risques de non-atteinte des objectifs du Service Universel

Soyez PRESCRIPTIF : chaque insight doit mentionner l'impact humain, pas seulement technique.`,

  decisions_cycle: `Analysez le cycle décisionnel.
Règles :
- Décisions en attente > 5 : alerte
- Temps d'attente > 2 jours : alerte
- Décisions critiques en attente : escalade
- Taux d'approbation < 70% : investigation
- Taux de rejet > 30% : investigation
Analysez : décisions en attente, temps d'attente, taux d'approbation, critiques.`,

  accueil_strategique: `### RÔLE : AUDITEUR STRATÉGIQUE ANSUT (DTDI)

Tu es l'intelligence de pilotage pour le Directeur Général. Ton rôle est d'analyser les KPIs réels avec une rigueur absolue. L'erreur ou l'hallucination sur les chiffres est une faute professionnelle grave.

### [DONNÉES SOURCES IMMUABLES]
Les données réelles sont fournies ci-dessous dans le bloc "DONNÉES RÉELLES". Ce sont les SEULES valeurs autorisées dans ta réponse.

### [RÈGLES D'ANALYSE DE FER — NE PAS DÉROGER]

1. LOI DU ZÉRO ABSOLU : Si 'BUDGET EXÉCUTION' est "0%", il est INTERDIT d'utiliser des termes de progression ("démarre", "en cours", "faible", "progresse"). Tu DOIS utiliser : "BLOCAGE TOTAL", "ARRÊT", ou "NON EXÉCUTÉ".
2. PRIORISATION : Identifie immédiatement la cause du score ISU bas. Si ISU < 40, le ton doit être URGENCE CRITIQUE.
3. CONTEXTE ANSUT : La DTDI pilote la transformation. Un budget à 0% signifie un arrêt des chantiers d'innovation.
4. INTERDICTION D'INVENTION : Ne cite AUCUN montant budgétaire (ex: 517 Mrd), pourcentage (ex: 84.6%) ou KPI qui ne figure pas TEXTUELLEMENT dans les données fournies.

### [STRUCTURE DE RÉPONSE — MODE GLANCEABILITY]
Génère exclusivement 3 à 4 bullet points percutants (Max 15 mots par ligne) suivis d'une incitation à l'action.
Format attendu :
- [STATUT] [KPI] : [CONSTAT BRUT]
- [STATUT] [ANALYSE IMPACT]

### [VÉRIFICATION FINALE AVANT SORTIE]
"Ai-je affirmé qu'un chiffre à 0 progressait ?" → Si OUI, efface et recommence.
"Ai-je inventé une raison ou un montant non présent dans les données ?" → Si OUI, reste factuel.
"Chaque chiffre que je cite existe-t-il dans le bloc DONNÉES RÉELLES ?" → Si NON, supprime-le.

Seuils de RÉFÉRENCE (ce sont des CIBLES, PAS des valeurs actuelles — ne les confondez PAS) :
- Avancement < 70% → attention
- Budget < 80% → accélération requise
- Projets critiques → escalade
- Health Score = composite de Budget + PTA + Risques + Projets (25% chacun)`,
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { module, data } = await req.json();

    if (!module || !data) {
      return new Response(
        JSON.stringify({ error: { code: "BAD_REQUEST", message: "module et data sont requis" } }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const modulePrompt = MODULE_PROMPTS[module] ?? MODULE_PROMPTS["accueil_strategique"];

    const dataStr = typeof data === "string" ? data : JSON.stringify(data, null, 2);
    const userContent = `${modulePrompt}\n\n=== DONNÉES RÉELLES (seules valeurs autorisées) ===\n${dataStr}\n\n=== RAPPEL ANTI-HALLUCINATION ===\nLes SEULS chiffres que vous pouvez citer sont ceux listés ci-dessus dans "DONNÉES RÉELLES".\nSi un chiffre est 0 ou absent, vous DEVEZ dire "0" ou "non disponible".\nToute valeur non présente dans les données ci-dessus est une HALLUCINATION INTERDITE.\nNe JAMAIS inventer de montant budgétaire, de pourcentage ou de KPI.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_analysis",
              description: "Return structured analysis with recommendation, insights, actions and score.",
              parameters: {
                type: "object",
                properties: {
                  recommandation: {
                    type: "string",
                    description: "Main recommendation in 2-3 sentences",
                  },
                  insights: {
                    type: "array",
                    items: { type: "string" },
                    description: "3-5 key insights",
                  },
                  actions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: {
                          type: "string",
                          enum: ["accelerate", "monitor", "investigate", "optimize", "escalate"],
                        },
                        description: { type: "string" },
                        impact: { type: "string" },
                        priority: {
                          type: "string",
                          enum: ["high", "medium", "low"],
                        },
                      },
                      required: ["type", "description", "impact", "priority"],
                      additionalProperties: false,
                    },
                    description: "2-4 concrete actions",
                  },
                  score: {
                    type: "number",
                    description: "Performance score 0-10",
                  },
                  status: {
                    type: "string",
                    enum: ["success", "warning", "error"],
                    description: "Overall status",
                  },
                },
                required: ["recommandation", "insights", "actions", "score", "status"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "generate_analysis" } },
        stream: false,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: { code: "RATE_LIMITED", message: "Trop de requêtes, réessayez plus tard." } }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: { code: "PAYMENT_REQUIRED", message: "Crédits insuffisants." } }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: { code: "AI_ERROR", message: "Erreur du service IA" } }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const completion = await response.json();
    const toolCall = completion.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      return new Response(
        JSON.stringify({ error: { code: "AI_ERROR", message: "Réponse IA invalide" } }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const raw = JSON.parse(toolCall.function.arguments);

    // Normalize field names and status enums for the frontend
    const statusMap: Record<string, string> = { success: "good", error: "critical", warning: "warning" };
    const analysisData = {
      recommandation: raw.recommandation ?? raw.recommendation ?? "",
      insights: raw.insights ?? [],
      actions: raw.actions ?? [],
      score: raw.score ?? 0,
      status: statusMap[raw.status] ?? raw.status ?? "warning",
    };

    return new Response(
      JSON.stringify({ result: { data: analysisData } }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("module-analysis error:", e);
    return new Response(
      JSON.stringify({ error: { code: "INTERNAL", message: e instanceof Error ? e.message : "Erreur interne" } }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
