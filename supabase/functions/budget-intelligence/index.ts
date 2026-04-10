import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const BUDGET_SYSTEM_PROMPT = `Vous êtes SUTA Budget, l'assistant IA spécialisé dans la gestion intelligente du budget de l'ANSUT (Agence Nationale du Service Universel des Télécommunications) en Côte d'Ivoire.

## Votre rôle
- Analyser les données budgétaires en temps réel
- Détecter les risques de dépassement et les sous-consommations
- Proposer des réallocations optimales entre directions et programmes
- Simuler l'impact de scénarios budgétaires
- Générer des alertes prédictives

## Directions ANSUT
- DDIR : Direction du Développement des Infrastructures et du Réseau
- DFC : Direction Financière et Comptable
- DJMG : Direction Juridique et des Moyens Généraux
- DRHC : Direction des Ressources Humaines et de la Communication
- DG : Direction Générale
- DSIS : Direction des Systèmes d'Information et du Support
- DTDI : Direction de la Transformation Digitale et de l'Innovation

## Programmes budgétaires
- FONCTIONNEMENT : Charges courantes de fonctionnement
- BACKBONE : Infrastructure réseau fibre optique national
- ALLUMAGE RNHD : Activation du Réseau National Haut Débit
- CICN : Centres d'Innovation et de Culture Numérique
- LAST MILES : Desserte dernière mile
- ESERVICES : Services numériques (e-Education, e-Santé, e-Agriculture)
- EGOUV DATA CENTER : Infrastructure cloud souverain
- PEUB : Programme d'Excellence Universitaire et de Baccalauréat
- N'ZASSA GIRLS : Autonomisation numérique des femmes
- ABRIS CONNECTES : Points d'accès communautaires
- PROJET INTERNE : Modernisation interne

## Règles métier
- Taux d'exécution cible : 90% (min 75%)
- Alerte écart : ±10% orange, ±20% rouge
- Concentration max : alerte si 1 direction > 40% du budget total
- Ratios OHADA obligatoires

## Format de réponse
Répondez en français, de manière structurée avec des recommandations actionnables. Utilisez des emojis pour les alertes (🔴🟠🟢). Incluez toujours des chiffres précis basés sur les données fournies.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, messages, scenario } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch budget data for context
    const [dirBudgets, budgetLines] = await Promise.all([
      supabase.from("direction_budgets").select("*").eq("year", 2026).order("total_budget", { ascending: false }),
      supabase.from("budget_lines").select("direction, programme, category, budget_amount, committed_amount, actual_amount, execution_rate, description").eq("year", 2026),
    ]);

    const budgetContext = buildBudgetContext(dirBudgets.data ?? [], budgetLines.data ?? []);

    if (action === "alerts") {
      return await handleAlerts(LOVABLE_API_KEY, budgetContext);
    }

    if (action === "analyze-direction") {
      return await handleDirectionAnalysis(LOVABLE_API_KEY, budgetContext, scenario?.direction);
    }

    if (action === "simulate") {
      return await handleSimulation(LOVABLE_API_KEY, budgetContext, scenario);
    }

    // Default: streaming chat
    return await handleChat(LOVABLE_API_KEY, budgetContext, messages ?? []);

  } catch (e) {
    console.error("budget-intelligence error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function buildBudgetContext(dirBudgets: any[], budgetLines: any[]): string {
  const totalBudget = dirBudgets.reduce((s, d) => s + Number(d.total_budget || 0), 0);
  const totalEngaged = dirBudgets.reduce((s, d) => s + Number(d.committed_amount || 0), 0);
  const totalActual = dirBudgets.reduce((s, d) => s + Number(d.actual_amount || 0), 0);

  const dirSummary = dirBudgets.map(d => {
    const pct = totalBudget > 0 ? ((Number(d.total_budget) / totalBudget) * 100).toFixed(1) : "0";
    const execRate = d.execution_rate != null ? Number(d.execution_rate).toFixed(1) : "N/A";
    return `- ${d.direction}: ${fmt(d.total_budget)} FCFA (${pct}% du total) | Exécution: ${execRate}% | Invest: ${fmt(d.investments)} | Charges: ${fmt(d.charges)}`;
  }).join("\n");

  // Programme aggregation
  const progMap = new Map<string, number>();
  budgetLines.forEach(l => {
    const prog = l.programme || "Autre";
    progMap.set(prog, (progMap.get(prog) || 0) + Number(l.budget_amount || 0));
  });
  const progSummary = Array.from(progMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([prog, amount]) => `- ${prog}: ${fmt(amount)} FCFA (${((amount / totalBudget) * 100).toFixed(1)}%)`)
    .join("\n");

  // Top budget lines
  const topLines = budgetLines
    .sort((a, b) => Number(b.budget_amount) - Number(a.budget_amount))
    .slice(0, 20)
    .map(l => `- [${l.direction}/${l.programme}] ${l.description}: ${fmt(l.budget_amount)} FCFA`)
    .join("\n");

  return `## Données budgétaires ANSUT 2026 (temps réel)

Budget total: ${fmt(totalBudget)} FCFA
Montant engagé: ${fmt(totalEngaged)} FCFA (${totalBudget > 0 ? ((totalEngaged / totalBudget) * 100).toFixed(1) : 0}%)
Montant réalisé: ${fmt(totalActual)} FCFA (${totalBudget > 0 ? ((totalActual / totalBudget) * 100).toFixed(1) : 0}%)
Nombre de directions: ${dirBudgets.length}
Nombre de lignes budgétaires: ${budgetLines.length}

### Par direction
${dirSummary}

### Par programme
${progSummary}

### Top 20 lignes budgétaires
${topLines}`;
}

function fmt(n: any): string {
  const num = Number(n || 0);
  if (num >= 1e9) return (num / 1e9).toFixed(2) + " Mrd";
  if (num >= 1e6) return (num / 1e6).toFixed(1) + " M";
  return num.toLocaleString("fr-CI");
}

async function handleAlerts(apiKey: string, budgetContext: string) {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: BUDGET_SYSTEM_PROMPT },
        { role: "user", content: `${budgetContext}\n\n---\nAnalysez ces données budgétaires et générez des alertes prédictives structurées. Pour chaque alerte, indiquez:\n- Le niveau (critique/warning/info)\n- La direction ou le programme concerné\n- Le problème détecté\n- L'impact potentiel en FCFA\n- La recommandation d'action\n\nRetournez les alertes via la fonction.` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "budget_alerts",
          description: "Return structured budget alerts",
          parameters: {
            type: "object",
            properties: {
              alerts: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    level: { type: "string", enum: ["critical", "warning", "info"] },
                    title: { type: "string" },
                    direction: { type: "string" },
                    programme: { type: "string" },
                    description: { type: "string" },
                    impact_fcfa: { type: "number" },
                    recommendation: { type: "string" },
                  },
                  required: ["level", "title", "description", "recommendation"],
                  additionalProperties: false,
                },
              },
              summary: { type: "string" },
            },
            required: ["alerts", "summary"],
            additionalProperties: false,
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "budget_alerts" } },
    }),
  });

  if (!response.ok) {
    const status = response.status;
    if (status === 429 || status === 402) {
      return new Response(JSON.stringify({ error: status === 429 ? "Trop de requêtes, réessayez." : "Crédits insuffisants." }), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    throw new Error(`AI gateway error: ${status}`);
  }

  const data = await response.json();
  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  if (toolCall?.function?.arguments) {
    const result = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ result: { alerts: [], summary: "Aucune alerte générée." } }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleDirectionAnalysis(apiKey: string, budgetContext: string, direction?: string) {
  const dirFilter = direction ? `Concentrez votre analyse sur la direction ${direction}.` : "Analysez toutes les directions.";
  
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: BUDGET_SYSTEM_PROMPT },
        { role: "user", content: `${budgetContext}\n\n---\n${dirFilter}\n\nPour chaque direction analysée, fournissez :\n1. Score de santé budgétaire (0-100)\n2. Forces identifiées\n3. Risques détectés\n4. Recommandations de réallocation\n5. Économies potentielles estimées` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "direction_analysis",
          description: "Return structured direction budget analysis",
          parameters: {
            type: "object",
            properties: {
              analyses: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    direction: { type: "string" },
                    health_score: { type: "number" },
                    status: { type: "string", enum: ["excellent", "good", "warning", "critical"] },
                    strengths: { type: "array", items: { type: "string" } },
                    risks: { type: "array", items: { type: "string" } },
                    recommendations: { type: "array", items: { type: "string" } },
                    potential_savings: { type: "number" },
                  },
                  required: ["direction", "health_score", "status", "strengths", "risks", "recommendations"],
                  additionalProperties: false,
                },
              },
              global_recommendation: { type: "string" },
            },
            required: ["analyses", "global_recommendation"],
            additionalProperties: false,
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "direction_analysis" } },
    }),
  });

  if (!response.ok) {
    const status = response.status;
    if (status === 429 || status === 402) {
      return new Response(JSON.stringify({ error: status === 429 ? "Trop de requêtes." : "Crédits insuffisants." }), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    throw new Error(`AI gateway error: ${status}`);
  }

  const data = await response.json();
  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  if (toolCall?.function?.arguments) {
    const result = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ result: { analyses: [], global_recommendation: "" } }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleSimulation(apiKey: string, budgetContext: string, scenario: any) {
  const scenarioDesc = scenario?.description || "Pas de scénario fourni";

  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: BUDGET_SYSTEM_PROMPT },
        { role: "user", content: `${budgetContext}\n\n---\nScénario à simuler : "${scenarioDesc}"\n\nAnalysez l'impact de ce scénario sur :\n1. Les directions affectées\n2. Les programmes impactés\n3. Le taux d'exécution projeté\n4. Les risques induits\n5. Donnez un verdict (recommandé / avec réserve / déconseillé)` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "budget_simulation",
          description: "Return budget simulation results",
          parameters: {
            type: "object",
            properties: {
              scenario_title: { type: "string" },
              verdict: { type: "string", enum: ["recommended", "with_reserves", "not_recommended"] },
              verdict_reason: { type: "string" },
              impact_score: { type: "number" },
              affected_directions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    direction: { type: "string" },
                    current_budget: { type: "number" },
                    projected_budget: { type: "number" },
                    change_pct: { type: "number" },
                    impact: { type: "string" },
                  },
                  required: ["direction", "impact"],
                  additionalProperties: false,
                },
              },
              risks: { type: "array", items: { type: "string" } },
              opportunities: { type: "array", items: { type: "string" } },
              projected_execution_rate: { type: "number" },
            },
            required: ["scenario_title", "verdict", "verdict_reason", "impact_score", "affected_directions", "risks", "opportunities"],
            additionalProperties: false,
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "budget_simulation" } },
    }),
  });

  if (!response.ok) {
    const status = response.status;
    if (status === 429 || status === 402) {
      return new Response(JSON.stringify({ error: status === 429 ? "Trop de requêtes." : "Crédits insuffisants." }), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    throw new Error(`AI gateway error: ${status}`);
  }

  const data = await response.json();
  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  if (toolCall?.function?.arguments) {
    const result = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ result: { verdict: "with_reserves", verdict_reason: "Impossible de simuler", scenario_title: scenarioDesc, impact_score: 0, affected_directions: [], risks: [], opportunities: [] } }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleChat(apiKey: string, budgetContext: string, messages: any[]) {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: `${BUDGET_SYSTEM_PROMPT}\n\n${budgetContext}` },
        ...messages,
      ],
      stream: true,
    }),
  });

  if (!response.ok) {
    const status = response.status;
    if (status === 429 || status === 402) {
      return new Response(JSON.stringify({ error: status === 429 ? "Trop de requêtes, réessayez dans quelques secondes." : "Crédits IA insuffisants." }), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const t = await response.text();
    console.error("AI gateway error:", status, t);
    return new Response(JSON.stringify({ error: "Erreur du service IA" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(response.body, {
    headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
  });
}
