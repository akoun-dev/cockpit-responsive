import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const body = await req.json();
  const budgetLines = body.budgetLines ?? [];

  if (budgetLines.length === 0) {
    return new Response(JSON.stringify({ error: "No budget lines provided" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }

  // Map JSON keys to DB columns
  const rows = budgetLines.map((l: any) => ({
    year: l.year,
    programme: l.programme,
    direction: l.direction,
    reference_erp: l.referenceErp,
    description: l.description,
    category: l.category,
    budget_amount: l.budgetAmount,
    committed_amount: 0,
    actual_amount: 0,
    status: "active",
  }));

  // Insert in batches of 50
  let inserted = 0;
  for (let i = 0; i < rows.length; i += 50) {
    const batch = rows.slice(i, i + 50);
    const { error } = await supabase.from("budget_lines").insert(batch);
    if (error) {
      return new Response(JSON.stringify({ error: error.message, inserted }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }
    inserted += batch.length;
  }

  // Also update PTA objectives with real values if provided
  const ptaUpdates = body.ptaUpdates ?? [];
  let ptaUpdated = 0;
  for (const upd of ptaUpdates) {
    const { error } = await supabase
      .from("pta_objectives")
      .update({
        target_value: upd.target_value,
        current_value: upd.current_value,
        budget_allocated: upd.budget_allocated,
        budget_consumed: upd.budget_consumed,
      })
      .eq("reference", upd.reference);
    if (!error) ptaUpdated++;
  }

  return new Response(
    JSON.stringify({ success: true, budget_lines_inserted: inserted, pta_updated: ptaUpdated }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
