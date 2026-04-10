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
    const AZURE_AI_API_KEY = Deno.env.get("AZURE_AI_API_KEY");
    const AZURE_AI_ENDPOINT = Deno.env.get("AZURE_AI_ENDPOINT");

    if (!AZURE_AI_API_KEY) throw new Error("AZURE_AI_API_KEY is not configured");
    if (!AZURE_AI_ENDPOINT) throw new Error("AZURE_AI_ENDPOINT is not configured");

    const { messages, action, context, stream = false, model, temperature = 0.7, max_tokens = 4096 } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: { code: "BAD_REQUEST", message: "Le champ 'messages' est requis (tableau non vide)." } }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build system prompt based on action
    const systemPrompt = buildSystemPrompt(action, context);

    const allMessages = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    // Normalize endpoint: ensure it ends without trailing slash
    const baseUrl = AZURE_AI_ENDPOINT.replace(/\/+$/, "");
    const apiUrl = `${baseUrl}/openai/deployments/${model || "gpt-4o"}/chat/completions?api-version=2024-12-01-preview`;

    const body: Record<string, unknown> = {
      messages: allMessages,
      temperature,
      max_tokens,
      stream,
    };

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "api-key": AZURE_AI_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: { code: "RATE_LIMITED", message: "Trop de requêtes Azure AI, réessayez plus tard." } }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 401 || response.status === 403) {
        return new Response(
          JSON.stringify({ error: { code: "AUTH_ERROR", message: "Clé API Azure AI invalide ou accès refusé." } }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("Azure AI error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: { code: "AZURE_ERROR", message: `Erreur Azure AI (${response.status})` } }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Streaming mode: forward SSE stream directly
    if (stream) {
      return new Response(response.body, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    // Non-streaming: parse and return structured result
    const completion = await response.json();
    const content = completion.choices?.[0]?.message?.content ?? "";
    const usage = completion.usage ?? null;

    return new Response(
      JSON.stringify({
        result: {
          content,
          model: completion.model,
          usage,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("azure-ai error:", e);
    return new Response(
      JSON.stringify({ error: { code: "INTERNAL", message: e instanceof Error ? e.message : "Erreur interne" } }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

/**
 * Build a context-aware system prompt based on the action type.
 */
function buildSystemPrompt(action?: string, context?: Record<string, unknown>): string {
  const base = `Tu es un assistant IA de l'ANSUT (Agence Nationale du Service Universel des Télécommunications, Côte d'Ivoire).
Tu es expert en gestion de projets télécoms, gouvernance, finances publiques, ressources humaines et stratégie digitale.
Réponds toujours en français. Sois précis, factuel et structuré. Utilise le format Markdown.`;

  const contextBlock = context
    ? `\n\nContexte fourni :\n${JSON.stringify(context, null, 2)}`
    : "";

  switch (action) {
    case "analyse_strategique":
      return `${base}\n\nTu analyses les données stratégiques de l'ANSUT. Fournis des recommandations actionnables avec priorités.${contextBlock}`;

    case "analyse_financiere":
      return `${base}\n\nTu analyses les données financières et budgétaires. Identifie les écarts, tendances et risques budgétaires.${contextBlock}`;

    case "analyse_rh":
      return `${base}\n\nTu analyses les données RH. Évalue la masse salariale, les effectifs, la parité et les besoins en formation.${contextBlock}`;

    case "analyse_risques":
      return `${base}\n\nTu analyses le registre des risques. Évalue la criticité, propose des plans de mitigation et identifie les risques émergents.${contextBlock}`;

    case "analyse_projets":
      return `${base}\n\nTu analyses le portefeuille de projets. Évalue l'avancement, les retards, la consommation budgétaire et les dépendances.${contextBlock}`;

    case "redaction":
      return `${base}\n\nTu rédiges des documents professionnels (notes, rapports, courriers). Adopte un ton institutionnel formel.${contextBlock}`;

    case "chat":
    default:
      return `${base}\n\nRéponds aux questions de manière concise et utile.${contextBlock}`;
  }
}
