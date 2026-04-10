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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth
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

    // Parse body
    const { route, input } = await req.json();

    if (route === "byDirection") {
      const year = input?.year;
      if (!year) return jsonRes({ error: { code: "BAD_REQUEST", message: "year requis" } }, 400);

      const { data, error } = await supabase
        .from("direction_budgets")
        .select("direction, total_budget, actual_amount, execution_rate")
        .eq("year", year)
        .order("total_budget", { ascending: false });

      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);

      return jsonRes({
        result: {
          data: (data ?? []).map((r) => ({
            direction: r.direction,
            totalBudget: Number(r.total_budget),
            executedAmount: Number(r.actual_amount ?? 0),
            executionRate: Number(r.execution_rate ?? 0),
          })),
        },
      });
    }

    if (route === "byYear") {
      const direction = input?.direction;
      let query = supabase
        .from("direction_budgets")
        .select("year, total_budget, actual_amount, execution_rate");

      if (direction) query = query.eq("direction", direction);

      const { data, error } = await query.order("year", { ascending: true });
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);

      // Aggregate by year
      const yearMap = new Map<number, { totalBudget: number; executedAmount: number }>();
      for (const r of data ?? []) {
        const y = r.year;
        const entry = yearMap.get(y) ?? { totalBudget: 0, executedAmount: 0 };
        entry.totalBudget += Number(r.total_budget);
        entry.executedAmount += Number(r.actual_amount ?? 0);
        yearMap.set(y, entry);
      }

      return jsonRes({
        result: {
          data: Array.from(yearMap.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([year, v]) => ({
              year,
              totalBudget: v.totalBudget,
              executedAmount: v.executedAmount,
              executionRate: v.totalBudget > 0 ? Math.round((v.executedAmount / v.totalBudget) * 100) : 0,
            })),
        },
      });
    }

    if (route === "budgetTrend") {
      const { direction, startYear, endYear } = input ?? {};
      if (!direction || !startYear || !endYear) {
        return jsonRes({ error: { code: "BAD_REQUEST", message: "direction, startYear, endYear requis" } }, 400);
      }

      const { data, error } = await supabase
        .from("direction_budgets")
        .select("year, direction, total_budget")
        .eq("direction", direction)
        .gte("year", startYear)
        .lte("year", endYear)
        .order("year", { ascending: true });

      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);

      const rows = data ?? [];
      const result = rows.map((r, i) => {
        const budget = Number(r.total_budget);
        let trend: "up" | "down" | "stable" = "stable";
        if (i > 0) {
          const prev = Number(rows[i - 1].total_budget);
          if (budget > prev) trend = "up";
          else if (budget < prev) trend = "down";
        }
        return { year: r.year, direction: r.direction, totalBudget: budget, trend };
      });

      return jsonRes({ result: { data: result } });
    }

    return jsonRes({ error: { code: "BAD_REQUEST", message: `Route inconnue: ${route}` } }, 400);
  } catch (e) {
    return jsonRes({ error: { code: "INTERNAL", message: e instanceof Error ? e.message : "Erreur interne" } }, 500);
  }
});
