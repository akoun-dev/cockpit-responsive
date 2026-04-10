import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const DIRECTION_MAP: Record<string, string> = {
  DDIR: "Direction Développement des Infrastructures et RNHD",
  DSIS: "Direction Solutions et Intégration des Services",
  DTDI: "Direction Transformation Digitale et Innovation",
  DRHC: "Direction Ressources Humaines et Communication",
  DFC: "Direction Finance et Comptabilité",
  DJMG: "Direction Juridique et Moyens Généraux",
  DDG: "Direction Générale",
  // Aliases for common typos/variants
  DFINANCE: "Direction Finance et Comptabilité",
  DRHE: "Direction Ressources Humaines et Communication",
  DG: "Direction Générale",
};

const DIRECTION_CODES = Object.keys(DIRECTION_MAP);
const DIRECTION_TARGETS: Record<string, number> = {
  DDIR: 28, DSIS: 20, DTDI: 18, DRHC: 15, DFC: 16, DJMG: 12, DDG: 8,
};

function mapEmployee(emp: any): any {
  const matricule = emp.id?.replace("EMP-", "") || "00000";
  return {
    matricule,
    full_name: emp.nom,
    email: emp.email || null,
    phone: emp.telephone || null,
    direction: DIRECTION_MAP[emp.direction] || emp.direction,
    position: emp.poste || null,
    photo_url: emp.photo?.url || null,
    hire_date: emp.dateEmbauche || null,
    gender: emp.genre || "M",
    status: emp.statut === "actif" ? "actif" : "inactif",
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    const supabase = createClient(supabaseUrl, serviceKey);

    const body = await req.json();
    const jsonEmployees: any[] = body.employes || [];

    // Step 1: Map and upsert the 8 provided employees
    const mapped = jsonEmployees.map(mapEmployee);

    let upserted = 0;
    if (mapped.length > 0) {
      const { error } = await supabase
        .from("employees")
        .upsert(mapped, { onConflict: "matricule" });
      if (error) throw new Error(`Upsert error: ${error.message}`);
      upserted = mapped.length;
    }

    // Step 2: Count how many we need to generate per direction
    const existingMatricules = new Set(mapped.map((m) => m.matricule));

    // Check existing employees in DB to avoid duplicates
    const { data: existingDb } = await supabase
      .from("employees")
      .select("matricule, direction")
      .order("matricule", { ascending: false })
      .limit(500);

    const existingByDirection: Record<string, number> = {};
    let maxMatriculeNum = 8;
    for (const e of existingDb || []) {
      const num = parseInt(e.matricule, 10);
      if (num > maxMatriculeNum) maxMatriculeNum = num;
      for (const [code, name] of Object.entries(DIRECTION_MAP)) {
        if (e.direction === name) {
          existingByDirection[code] = (existingByDirection[code] || 0) + 1;
        }
      }
    }
    // Also count the ones we just upserted
    for (const m of mapped) {
      for (const [code, name] of Object.entries(DIRECTION_MAP)) {
        if (m.direction === name) {
          existingByDirection[code] = (existingByDirection[code] || 0) + 1;
        }
      }
    }

    // Calculate remaining to generate per direction
    const toGenerate: { code: string; name: string; count: number }[] = [];
    let totalToGenerate = 0;
    for (const code of DIRECTION_CODES) {
      const target = DIRECTION_TARGETS[code];
      const existing = existingByDirection[code] || 0;
      const remaining = Math.max(0, target - existing);
      if (remaining > 0) {
        toGenerate.push({ code, name: DIRECTION_MAP[code], count: remaining });
        totalToGenerate += remaining;
      }
    }

    let generated = 0;

    if (totalToGenerate > 0 && lovableKey) {
      // Step 3: Use AI to generate realistic employee data
      const prompt = `Génère exactement ${totalToGenerate} employés fictifs mais réalistes pour l'ANSUT (Agence Nationale du Service Universel des Télécommunications) en Côte d'Ivoire.

Répartition par direction:
${toGenerate.map((d) => `- ${d.name}: ${d.count} employés`).join("\n")}

Pour chaque employé, fournis un objet JSON avec:
- full_name: nom ivoirien réaliste (format "NOM Prénom")
- gender: "M" ou "F" (environ 65% hommes, 35% femmes)
- position: poste réaliste pour la direction (Ingénieur, Analyste, Technicien, Chef de service, Comptable, etc.)
- direction: le nom complet de la direction tel que listé ci-dessus
- email: format prenom.nom@ansut.ci
- phone: format "+225 27 20 XX XX XX"
- hire_date: date entre 2010-01-01 et 2025-12-31 au format YYYY-MM-DD

Réponds UNIQUEMENT avec un tableau JSON, sans markdown, sans explication.`;

      const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lovableKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: "Tu es un générateur de données RH. Réponds uniquement en JSON valide." },
            { role: "user", content: prompt },
          ],
        }),
      });

      if (!aiResp.ok) {
        const errText = await aiResp.text();
        console.error("AI error:", aiResp.status, errText);
        // Continue without generating - we still imported the 8
      } else {
        const aiData = await aiResp.json();
        let content = aiData.choices?.[0]?.message?.content || "";
        
        // Clean markdown fences if present
        content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
        
        try {
          const generatedEmps: any[] = JSON.parse(content);
          
          // Assign matricules and prepare for insert
          let nextMatricule = maxMatriculeNum + 1;
          const toInsert = generatedEmps.map((emp: any) => {
            const matricule = String(nextMatricule++).padStart(5, "0");
            return {
              matricule,
              full_name: emp.full_name,
              email: emp.email || null,
              phone: emp.phone || null,
              direction: emp.direction,
              position: emp.position || null,
              gender: emp.gender || "M",
              status: "actif",
              hire_date: emp.hire_date || null,
              photo_url: `https://s3.amazonaws.com/ansut-personnel/2026/${
                Object.entries(DIRECTION_MAP).find(([_, v]) => v === emp.direction)?.[0] || "DDIR"
              }/EMP-${matricule}/photo-thumb.jpg`,
            };
          });

          // Batch insert
          for (let i = 0; i < toInsert.length; i += 50) {
            const batch = toInsert.slice(i, i + 50);
            const { error } = await supabase
              .from("employees")
              .upsert(batch, { onConflict: "matricule" });
            if (error) {
              console.error("Batch insert error:", error.message);
            } else {
              generated += batch.length;
            }
          }
        } catch (parseErr) {
          console.error("AI JSON parse error:", parseErr, "Content:", content.substring(0, 200));
        }
      }
    }

    return new Response(
      JSON.stringify({
        result: {
          message: `Import terminé: ${upserted} employé(s) importé(s), ${generated} employé(s) généré(s)`,
          details: { imported: upserted, generated, total: upserted + generated },
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("import-personnel error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
