import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { employees } = await req.json();
    if (!Array.isArray(employees) || employees.length === 0) {
      return new Response(
        JSON.stringify({ error: "Tableau employees vide ou invalide" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 1. Fetch existing photo_url by matricule to preserve them
    const { data: existing } = await supabase
      .from("employees")
      .select("matricule, photo_url")
      .not("photo_url", "is", null);

    const photoMap: Record<string, string> = {};
    if (existing) {
      for (const e of existing) {
        if (e.photo_url) photoMap[e.matricule] = e.photo_url;
      }
    }

    // 2. Purge all employees
    const { error: delError } = await supabase
      .from("employees")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (delError) {
      console.error("Delete error:", delError);
      return new Response(
        JSON.stringify({ error: `Purge failed: ${delError.message}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Insert all employees in batches of 50
    const records = employees.map((e: Record<string, string>) => ({
      matricule: e.matricule,
      full_name: e.full_name,
      gender: e.gender || "M",
      position: e.position || null,
      email: e.email || null,
      department: e.department || null,
      direction: e.direction || "Non spécifiée",
      service: e.service || null,
      program_mtnd: e.program_mtnd || null,
      status: "actif",
      photo_url: photoMap[e.matricule] || null,
    }));

    let inserted = 0;
    let errors = 0;
    for (let i = 0; i < records.length; i += 50) {
      const batch = records.slice(i, i + 50);
      const { error } = await supabase.from("employees").insert(batch);
      if (error) {
        console.error(`Batch ${i} error:`, error);
        errors += batch.length;
      } else {
        inserted += batch.length;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        total: employees.length,
        inserted,
        errors,
        photos_preserved: Object.keys(photoMap).length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Sync error:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
