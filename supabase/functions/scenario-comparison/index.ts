import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Tu es un analyste stratégique de l'ANSUT (Agence Nationale du Service Universel des Télécommunications, Côte d'Ivoire).
On te demande de comparer deux scénarios/options pour aider à la prise de décision.
Analyse chaque option selon les critères suivants : avantages, inconvénients, impact global et un score sur 10.
Formule une recommandation finale claire et argumentée.
Contextualise tes réponses par rapport aux enjeux télécoms, transformation digitale et service universel en Côte d'Ivoire.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { topic, optionA, optionB } = await req.json();

    if (!topic || !optionA || !optionB) {
      return new Response(
        JSON.stringify({ error: { code: "BAD_REQUEST", message: "topic, optionA et optionB sont requis" } }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const userPrompt = `Sujet de décision : ${topic}\n\nOption A : ${optionA}\nOption B : ${optionB}\n\nCompare ces deux options et fournis ton analyse structurée.`;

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
              name: "compare_scenarios",
              description: "Return structured A/B scenario comparison with scores and recommendation.",
              parameters: {
                type: "object",
                properties: {
                  scenarioA: {
                    type: "object",
                    properties: {
                      pros: { type: "array", items: { type: "string" } },
                      cons: { type: "array", items: { type: "string" } },
                      impact: { type: "string" },
                      score: { type: "number" },
                    },
                    required: ["pros", "cons", "impact", "score"],
                    additionalProperties: false,
                  },
                  scenarioB: {
                    type: "object",
                    properties: {
                      pros: { type: "array", items: { type: "string" } },
                      cons: { type: "array", items: { type: "string" } },
                      impact: { type: "string" },
                      score: { type: "number" },
                    },
                    required: ["pros", "cons", "impact", "score"],
                    additionalProperties: false,
                  },
                  recommendation: { type: "string" },
                },
                required: ["scenarioA", "scenarioB", "recommendation"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "compare_scenarios" } },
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
  } catch (e) {
    console.error("scenario-comparison error:", e);
    return new Response(
      JSON.stringify({ error: { code: "INTERNAL", message: e instanceof Error ? e.message : "Erreur interne" } }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
