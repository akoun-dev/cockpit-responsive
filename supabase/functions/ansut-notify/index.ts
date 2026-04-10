import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * ANSUT Hub Notification Gateway
 * Supports: SMS, Email, Telegram
 *
 * POST body:
 *   { channel: "sms" | "email" | "telegram",
 *     to: string,           // phone(s) semicolon-separated or email
 *     text: string,         // message body
 *     subject?: string,     // email only
 *     cc?: string,          // email only
 *     from?: string }       // default "ANSUT"
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const ANSUT_HUB_URL = Deno.env.get("ANSUT_HUB_URL");
    if (!ANSUT_HUB_URL) throw new Error("ANSUT_HUB_URL is not configured");

    const ANSUT_HUB_USERNAME = Deno.env.get("ANSUT_HUB_USERNAME");
    if (!ANSUT_HUB_USERNAME) throw new Error("ANSUT_HUB_USERNAME is not configured");

    const ANSUT_HUB_PASSWORD = Deno.env.get("ANSUT_HUB_PASSWORD");
    if (!ANSUT_HUB_PASSWORD) throw new Error("ANSUT_HUB_PASSWORD is not configured");

    // Normalise base URL — strip known API suffixes to get gateway root
    let baseUrl = ANSUT_HUB_URL.replace(/\/+$/, "");
    baseUrl = baseUrl.replace(/\/api\/SendSMS$/i, "").replace(/\/api\/message\/send$/i, "");

    const body = await req.json();
    const { channel = "sms", to, text, subject, cc, from = "ANSUT" } = body;

    if (!to || !text) {
      return new Response(
        JSON.stringify({ error: { code: "BAD_REQUEST", message: "Missing 'to' or 'text'" } }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let apiUrl: string;
    let payload: Record<string, unknown>;

    if (channel === "sms") {
      // Use the dedicated SendSMS endpoint
      apiUrl = `${baseUrl}/api/SendSMS`;
      payload = {
        to,
        from,
        text,
        username: ANSUT_HUB_USERNAME,
        password: ANSUT_HUB_PASSWORD,
      };
    } else if (channel === "email") {
      apiUrl = `${baseUrl}/api/message/send`;
      payload = {
        to,
        cc: cc || null,
        bcc: null,
        subject: subject || "Notification ANSUT",
        content: text,
        ishtml: true,
        username: ANSUT_HUB_USERNAME,
        password: ANSUT_HUB_PASSWORD,
        channel: "Email",
      };
    } else if (channel === "telegram") {
      apiUrl = `${baseUrl}/api/message/send`;
      payload = {
        to,
        from,
        content: text,
        username: ANSUT_HUB_USERNAME,
        password: ANSUT_HUB_PASSWORD,
        channel: "Telegram",
      };
    } else {
      return new Response(
        JSON.stringify({ error: { code: "BAD_REQUEST", message: `Unknown channel: ${channel}` } }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`[ansut-notify] Sending ${channel} to ${to} via ${apiUrl}`);

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = { raw: responseText };
    }

    if (!response.ok) {
      console.error(`[ansut-notify] Gateway error [${response.status}]:`, responseText);
      return new Response(
        JSON.stringify({
          error: {
            code: "GATEWAY_ERROR",
            status: response.status,
            message: `ANSUT Hub returned ${response.status}`,
            details: responseData,
          },
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Log to audit trail
    try {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );
      await supabase.from("audit_trail").insert({
        table_name: "notifications",
        record_id: crypto.randomUUID(),
        action: "NOTIFY_SENT",
        changed_by: null,
        new_values: {
          channel,
          to,
          subject: subject || null,
          sent_at: new Date().toISOString(),
          gateway_response: responseData,
        },
      });
    } catch (e) {
      console.warn("[ansut-notify] Audit log failed:", e);
    }

    return new Response(
      JSON.stringify({ result: { success: true, channel, to, gateway: responseData } }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("[ansut-notify] Error:", e);
    return new Response(
      JSON.stringify({ error: { code: "INTERNAL", message: (e as Error).message } }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
