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

    // ── SITES ──
    if (route === "sites") {
      const { region, category, status } = input ?? {};
      let query = supabase.from("geo_sites").select("*").order("name");
      if (region) query = query.eq("region", region);
      if (category) query = query.eq("category", category);
      if (status) query = query.eq("status", status);
      const { data, error } = await query;
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);
      return jsonRes({ result: { data: data ?? [] } });
    }

    // ── SEGMENTS ──
    if (route === "segments") {
      const { status, technologie } = input ?? {};
      let query = supabase.from("geo_backbone_segments").select("*").order("name");
      if (status) query = query.eq("status", status);
      if (technologie) query = query.eq("technologie", technologie);
      const { data, error } = await query;
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);
      return jsonRes({ result: { data: data ?? [] } });
    }

    // ── COVERAGE ──
    if (route === "coverage") {
      const { region, technologie } = input ?? {};
      let query = supabase.from("geo_coverage_zones").select("*").order("name");
      if (region) query = query.eq("region", region);
      if (technologie) query = query.eq("technologie", technologie);
      const { data, error } = await query;
      if (error) return jsonRes({ error: { code: "INTERNAL", message: error.message } }, 500);
      return jsonRes({ result: { data: data ?? [] } });
    }

    // ── STATS ──
    if (route === "stats") {
      const [sitesRes, segRes, covRes] = await Promise.all([
        supabase.from("geo_sites").select("id, category"),
        supabase.from("geo_backbone_segments").select("id, distance_km"),
        supabase.from("geo_coverage_zones").select("id, population"),
      ]);

      if (sitesRes.error || segRes.error || covRes.error) {
        const msg = sitesRes.error?.message || segRes.error?.message || covRes.error?.message;
        return jsonRes({ error: { code: "INTERNAL", message: msg } }, 500);
      }

      const sites = sitesRes.data ?? [];
      const segments = segRes.data ?? [];
      const coverage = covRes.data ?? [];

      const totalBackboneKm = segments.reduce((s, r) => s + Number(r.distance_km ?? 0), 0);
      const totalPopulation = coverage.reduce((s, r) => s + Number(r.population ?? 0), 0);

      const byCategory: Record<string, number> = {};
      for (const s of sites) {
        byCategory[s.category] = (byCategory[s.category] ?? 0) + 1;
      }

      return jsonRes({
        result: {
          data: {
            totalSites: sites.length,
            totalBackboneKm: Math.round(totalBackboneKm * 10) / 10,
            totalPopulationCovered: totalPopulation,
            totalCoverageZones: coverage.length,
            sitesByCategory: byCategory,
          },
        },
      });
    }

    // ── EXPORT GEOJSON ──
    if (route === "exportGeoJson") {
      const { layers, region } = input ?? {};
      const selectedLayers: string[] = layers ?? ["sites", "segments", "coverage"];
      const features: unknown[] = [];

      if (selectedLayers.includes("sites")) {
        let q = supabase.from("geo_sites").select("*");
        if (region) q = q.eq("region", region);
        const { data } = await q;
        for (const s of data ?? []) {
          features.push({
            type: "Feature",
            geometry: { type: "Point", coordinates: [Number(s.lng), Number(s.lat)] },
            properties: { layer: "sites", name: s.name, code: s.code, category: s.category, region: s.region, status: s.status, type: s.type, ville: s.ville, operateur: s.operateur },
          });
        }
      }

      if (selectedLayers.includes("segments")) {
        const { data } = await supabase.from("geo_backbone_segments").select("*");
        for (const s of data ?? []) {
          features.push({
            type: "Feature",
            geometry: {
              type: "LineString",
              coordinates: [
                [Number(s.start_lng), Number(s.start_lat)],
                [Number(s.end_lng), Number(s.end_lat)],
              ],
            },
            properties: { layer: "segments", name: s.name, start: s.start_point_name, end: s.end_point_name, distance_km: s.distance_km, technologie: s.technologie, status: s.status, operateur: s.operateur },
          });
        }
      }

      if (selectedLayers.includes("coverage")) {
        let q = supabase.from("geo_coverage_zones").select("*");
        if (region) q = q.eq("region", region);
        const { data } = await q;
        for (const z of data ?? []) {
          features.push({
            type: "Feature",
            geometry: { type: "Point", coordinates: [Number(z.lng), Number(z.lat)] },
            properties: { layer: "coverage", name: z.name, region: z.region, radius_km: z.radius_km, population: z.population, technologie: z.technologie, type: z.type, operateur: z.operateur },
          });
        }
      }

      return jsonRes({
        result: {
          data: { type: "FeatureCollection", features },
        },
      });
    }

    return jsonRes({ error: { code: "BAD_REQUEST", message: `Route inconnue: ${route}` } }, 400);
  } catch (e) {
    return jsonRes({ error: { code: "INTERNAL", message: e instanceof Error ? e.message : "Erreur interne" } }, 500);
  }
});
