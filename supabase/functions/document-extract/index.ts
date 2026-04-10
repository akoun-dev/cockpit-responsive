import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { content, fileName } = await req.json();
    if (!content || typeof content !== "string") {
      return new Response(
        JSON.stringify({ error: "Le champ 'content' (texte du document) est requis." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `Vous êtes un extracteur de données structurées pour l'ANSUT.
À partir du texte d'un document (rapport, note, PV, courrier), extrayez les informations suivantes si présentes :
- KPIs (code, libellé, valeur, unité, cible)
- Montants financiers (montant, description, direction, catégorie)
- Dates clés (date, description, type)
- Décisions (problème, recommandation, responsable, deadline)
- Risques (description, probabilité, impact, catégorie)

Retournez UNIQUEMENT un JSON valide avec cette structure :
{
  "kpis": [{"code": "", "label": "", "value": null, "unit": "", "target": null}],
  "montants": [{"amount": 0, "description": "", "direction": "", "category": ""}],
  "dates": [{"date": "", "description": "", "type": ""}],
  "decisions": [{"problem": "", "recommendation": "", "responsible": "", "deadline": ""}],
  "risques": [{"description": "", "probability": 0, "impact": 0, "category": ""}],
  "summary": "Résumé en 2-3 phrases du document"
}

Si une catégorie n'a pas de données, retournez un tableau vide [].`;

    const truncatedContent = content.slice(0, 15000);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Extrayez les données structurées du document suivant (${fileName || "document"}) :\n\n${truncatedContent}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "extract_document_data",
              description: "Extract structured data from document text",
              parameters: {
                type: "object",
                properties: {
                  kpis: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        code: { type: "string" },
                        label: { type: "string" },
                        value: { type: "number" },
                        unit: { type: "string" },
                        target: { type: "number" },
                      },
                      required: ["label"],
                    },
                  },
                  montants: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        amount: { type: "number" },
                        description: { type: "string" },
                        direction: { type: "string" },
                        category: { type: "string" },
                      },
                      required: ["amount", "description"],
                    },
                  },
                  dates: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        date: { type: "string" },
                        description: { type: "string" },
                        type: { type: "string" },
                      },
                      required: ["date", "description"],
                    },
                  },
                  decisions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        problem: { type: "string" },
                        recommendation: { type: "string" },
                        responsible: { type: "string" },
                        deadline: { type: "string" },
                      },
                      required: ["problem"],
                    },
                  },
                  risques: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        description: { type: "string" },
                        probability: { type: "number" },
                        impact: { type: "number" },
                        category: { type: "string" },
                      },
                      required: ["description"],
                    },
                  },
                  summary: { type: "string" },
                },
                required: ["summary"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "extract_document_data" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Trop de requêtes, réessayez plus tard." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Crédits IA insuffisants." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI extraction failed");
    }

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    let extracted = { kpis: [], montants: [], dates: [], decisions: [], risques: [], summary: "" };

    if (toolCall?.function?.arguments) {
      try {
        extracted = typeof toolCall.function.arguments === "string"
          ? JSON.parse(toolCall.function.arguments)
          : toolCall.function.arguments;
      } catch {
        console.error("Failed to parse tool call arguments");
      }
    }

    return new Response(JSON.stringify({ result: extracted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("document-extract error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
