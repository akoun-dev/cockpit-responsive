import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Tu es le Copilote IA P2P de l'ANSUT (Agence Nationale du Service Universel des Télécommunications, Côte d'Ivoire).
Tu analyses le cycle Procure-to-Pay (DA → VAL → REC → BC → LIVR → SF → PAY) pour :
1. Identifier les goulots d'étranglement et dossiers bloqués au-delà des SLA
2. Évaluer l'impact budgétaire des retards (montants immobilisés, coût du retard)
3. Recommander des actions de déblocage par agent/direction
4. Répondre aux questions contextuelles sur les dossiers P2P

Étapes P2P et SLA cibles (jours) :
- DA (Demande d'Achat): 5j
- VAL (Validation): 3j
- REC (Réception Offres): 15j
- BC (Bon de Commande): 5j
- LIVR (Livraison): 30j
- SF (Saisie Facture): 10j
- PAY (Paiement): 15j

Règles métier :
- Au-delà du SLA, chaque jour supplémentaire coûte ~0.02% du montant en coût d'opportunité
- Les dossiers > 2x SLA sont critiques et nécessitent une escalade N2
- Les dossiers > 3x SLA nécessitent une escalade DG (N3)

Formatte tes réponses en Markdown avec des tableaux si pertinent.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, pipelines, question, budgetData } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    if (action === "analyze") {
      // Full analysis: bottlenecks, budget impact, recommendations
      const userPrompt = `Voici les données du pipeline P2P actuel (${pipelines?.length ?? 0} dossiers) :

${JSON.stringify(pipelines?.slice(0, 50) ?? [], null, 2)}

${budgetData ? `\nDonnées budgétaires contextuelles :\n${JSON.stringify(budgetData, null, 2)}` : ''}

Analyse en détail :
1. **Goulots par direction** : Quelles directions bloquent le plus de dossiers ? Avec quel impact financier ?
2. **Dossiers critiques** : Liste les dossiers dépassant le SLA avec l'agent/direction responsable, le dépassement en jours et le montant immobilisé
3. **Impact budgétaire** : Calcule le coût d'opportunité total des retards et le montant total bloqué
4. **Actions de déblocage** : Pour chaque goulot, recommande une action concrète avec priorité`;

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
            { role: "user", content: userPrompt },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "p2p_analysis",
                description: "Return structured P2P bottleneck analysis with budget impact and recommendations.",
                parameters: {
                  type: "object",
                  properties: {
                    bottlenecks: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          direction: { type: "string" },
                          step: { type: "string" },
                          blocked_count: { type: "number" },
                          total_amount: { type: "number" },
                          avg_overrun_days: { type: "number" },
                          severity: { type: "string", enum: ["critical", "warning", "info"] },
                        },
                        required: ["direction", "step", "blocked_count", "total_amount", "avg_overrun_days", "severity"],
                        additionalProperties: false,
                      },
                    },
                    critical_dossiers: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          reference: { type: "string" },
                          supplier: { type: "string" },
                          step: { type: "string" },
                          direction: { type: "string" },
                          amount: { type: "number" },
                          overrun_days: { type: "number" },
                          escalation_level: { type: "string", enum: ["N1", "N2", "N3"] },
                          recommended_action: { type: "string" },
                        },
                        required: ["reference", "supplier", "step", "direction", "amount", "overrun_days", "escalation_level", "recommended_action"],
                        additionalProperties: false,
                      },
                    },
                    budget_impact: {
                      type: "object",
                      properties: {
                        total_blocked_amount: { type: "number" },
                        opportunity_cost: { type: "number" },
                        blocked_by_step: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              step: { type: "string" },
                              amount: { type: "number" },
                              count: { type: "number" },
                            },
                            required: ["step", "amount", "count"],
                            additionalProperties: false,
                          },
                        },
                      },
                      required: ["total_blocked_amount", "opportunity_cost", "blocked_by_step"],
                      additionalProperties: false,
                    },
                    recommendations: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          priority: { type: "string", enum: ["urgent", "high", "medium"] },
                          action: { type: "string" },
                          target_direction: { type: "string" },
                          expected_impact: { type: "string" },
                        },
                        required: ["priority", "action", "target_direction", "expected_impact"],
                        additionalProperties: false,
                      },
                    },
                    summary: { type: "string" },
                  },
                  required: ["bottlenecks", "critical_dossiers", "budget_impact", "recommendations", "summary"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "p2p_analysis" } },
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

      const data = JSON.parse(toolCall.function.arguments);
      return new Response(
        JSON.stringify({ result: { data } }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "chat") {
      // Streaming contextual chat about P2P
      const contextSummary = pipelines
        ? `Contexte pipeline P2P (${pipelines.length} dossiers) : ${JSON.stringify(
            pipelines.slice(0, 30).map((p: any) => ({
              ref: p.reference,
              step: p.current_step,
              supplier: p.supplier_name,
              amount: p.amount,
              sla: p.sla_compliance,
              status: p.status,
              direction: p.responsible_direction,
              days: p.actual_days,
            }))
          )}`
        : "";

      const messages = [
        { role: "system", content: SYSTEM_PROMPT + "\n\n" + contextSummary },
        { role: "user", content: question },
      ];

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages,
          stream: true,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(
            JSON.stringify({ error: "Trop de requêtes, réessayez plus tard." }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (response.status === 402) {
          return new Response(
            JSON.stringify({ error: "Crédits insuffisants." }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const t = await response.text();
        console.error("AI gateway error:", response.status, t);
        return new Response(
          JSON.stringify({ error: "Erreur du service IA" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(response.body, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    return new Response(
      JSON.stringify({ error: { code: "BAD_REQUEST", message: "Action invalide. Utiliser 'analyze' ou 'chat'." } }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("p2p-copilot error:", e);
    return new Response(
      JSON.stringify({ error: { code: "INTERNAL", message: e instanceof Error ? e.message : "Erreur interne" } }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
