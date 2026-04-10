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

function toClient(r: Record<string, unknown>) {
  return {
    id: r.id,
    situation: r.situation,
    problem: r.problem,
    recommendation: r.recommendation,
    impactDelay: r.impact_delay,
    impactBudget: r.impact_budget,
    impactObjectives: r.impact_objectives,
    residualRisks: r.residual_risks,
    nextReview: r.next_review,
    responsibleName: r.responsible_name,
    responsibleRole: r.responsible_role,
    priority: r.priority,
    status: r.status,
    strategicAxis: r.strategic_axis,
    deadline: r.deadline,
    processingNotes: r.processing_notes,
    processedAt: r.processed_at,
    dataQuality: r.data_quality,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonRes({ error: { code: "UNAUTHORIZED", message: "Non authentifié" } }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return jsonRes({ error: { code: "UNAUTHORIZED", message: "Token invalide" } }, 401);
    }

    const { route, input } = await req.json();

    // ── LIST ──
    if (route === "list") {
      const { status, priority, limit } = input ?? {};
      let query = supabase
        .from("pending_decisions")
        .select("*")
        .order("created_at", { ascending: false });

      if (status) query = query.eq("status", status);
      if (priority) query = query.eq("priority", priority);
      if (limit) query = query.limit(limit);

      const { data, error } = await query;
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);

      return jsonRes({ result: { data: (data ?? []).map((r) => toClient(r as Record<string, unknown>)) } });
    }

    // ── CREATE ──
    if (route === "create") {
      const {
        situation, problem, recommendation,
        impacts, risks, nextReview,
        responsibleName, responsibleRole,
        priority, strategicAxis, deadline,
      } = input ?? {};

      if (!situation || !problem || !recommendation) {
        return jsonRes({ error: { code: "BAD_REQUEST", message: "situation, problem, recommendation requis" } }, 400);
      }

      const row = {
        situation,
        problem,
        recommendation,
        impact_delay: impacts?.delay ?? "",
        impact_budget: impacts?.budget ?? "",
        impact_objectives: impacts?.objectives ?? "",
        residual_risks: risks ?? "",
        next_review: nextReview ?? "",
        responsible_name: responsibleName ?? "",
        responsible_role: responsibleRole ?? "",
        priority: priority ?? "medium",
        strategic_axis: strategicAxis ?? "",
        deadline: deadline ?? "",
        status: "draft",
      };

      const { data, error } = await supabase.from("pending_decisions").insert(row).select().single();
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);

      return jsonRes({ result: { data: toClient(data as Record<string, unknown>) } }, 201);
    }

    // ── APPROVE ──
    if (route === "approve") {
      const { id, comment } = input ?? {};
      if (!id) return jsonRes({ error: { code: "BAD_REQUEST", message: "id requis" } }, 400);

      const payload: Record<string, unknown> = {
        status: "approved",
        processed_at: new Date().toISOString(),
      };
      if (comment) payload.processing_notes = comment;

      const { data, error } = await supabase.from("pending_decisions").update(payload).eq("id", id).select().single();
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);

      return jsonRes({ result: { data: toClient(data as Record<string, unknown>) } });
    }

    // ── DEFER ──
    if (route === "defer") {
      const { id, reason, newDate } = input ?? {};
      if (!id) return jsonRes({ error: { code: "BAD_REQUEST", message: "id requis" } }, 400);

      const payload: Record<string, unknown> = {
        status: "reported",
        processed_at: new Date().toISOString(),
        processing_notes: reason ?? null,
      };
      if (newDate) payload.next_review = newDate;

      const { data, error } = await supabase.from("pending_decisions").update(payload).eq("id", id).select().single();
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);

      return jsonRes({ result: { data: toClient(data as Record<string, unknown>) } });
    }

    // ── REJECT ──
    if (route === "reject") {
      const { id, reason } = input ?? {};
      if (!id) return jsonRes({ error: { code: "BAD_REQUEST", message: "id requis" } }, 400);

      const payload: Record<string, unknown> = {
        status: "rejected",
        processed_at: new Date().toISOString(),
        processing_notes: reason ?? null,
      };

      const { data, error } = await supabase.from("pending_decisions").update(payload).eq("id", id).select().single();
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);

      return jsonRes({ result: { data: toClient(data as Record<string, unknown>) } });
    }

    return jsonRes({ error: { code: "BAD_REQUEST", message: `Route inconnue: ${route}` } }, 400);
  } catch (e) {
    return jsonRes({ error: { code: "INTERNAL", message: e instanceof Error ? e.message : "Erreur interne" } }, 500);
  }
});
