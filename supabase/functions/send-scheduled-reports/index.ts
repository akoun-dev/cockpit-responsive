import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const ANSUT_HUB_URL = Deno.env.get("ANSUT_HUB_URL");
    const ANSUT_HUB_USERNAME = Deno.env.get("ANSUT_HUB_USERNAME");
    const ANSUT_HUB_PASSWORD = Deno.env.get("ANSUT_HUB_PASSWORD");
    const canSendEmail = !!(ANSUT_HUB_URL && ANSUT_HUB_USERNAME && ANSUT_HUB_PASSWORD);

    const now = new Date();
    const { data: schedules } = await supabase
      .from("report_schedules")
      .select("*")
      .eq("is_active", true);

    if (!schedules || schedules.length === 0) {
      return new Response(JSON.stringify({ result: { message: "No active schedules", sent: 0 } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let sent = 0;
    const errors: string[] = [];

    for (const schedule of schedules) {
      const lastRun = schedule.last_run_at ? new Date(schedule.last_run_at) : null;
      const isDue = !lastRun || isDueForRun(lastRun, schedule.frequency, now);
      if (!isDue) continue;

      const screens = (schedule.screens as string[]) ?? [];
      const { data: kpis } = await supabase
        .from("kpi_values")
        .select("screen, kpi_code, kpi_label, value_num, unit, status, target_num")
        .in("screen", screens)
        .eq("period_year", now.getFullYear())
        .order("screen")
        .limit(200);

      const reportContent = generateHtmlReport(schedule.name, screens, kpis ?? []);
      const reportText = generateTextReport(schedule.name, screens, kpis ?? []);

      const recipients = (schedule.recipients as string[]) ?? [];
      for (const recipient of recipients) {
        try {
          const isEmail = recipient.includes("@");
          const isPhone = /^225\d{10}$/.test(recipient.replace(/[^0-9]/g, ""));

          if (isEmail && canSendEmail) {
            // Send via ANSUT Hub Email
            let baseUrl = ANSUT_HUB_URL!.replace(/\/+$/, "");
            baseUrl = baseUrl.replace(/\/api\/SendSMS$/i, "").replace(/\/api\/message\/send$/i, "");
            const emailPayload = {
              to: recipient,
              cc: null,
              bcc: null,
              subject: `📊 Rapport: ${schedule.name} — ${now.toLocaleDateString("fr-FR")}`,
              content: reportContent,
              ishtml: true,
              username: ANSUT_HUB_USERNAME,
              password: ANSUT_HUB_PASSWORD,
              channel: "Email",
            };

            const emailRes = await fetch(`${baseUrl}/api/message/send`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(emailPayload),
            });

            const emailText = await emailRes.text();
            if (!emailRes.ok) {
              throw new Error(`Email gateway error [${emailRes.status}]: ${emailText}`);
            }
            console.log(`[REPORT] Email sent to ${recipient}`);
          } else if (isPhone && canSendEmail) {
            // Send SMS summary via ANSUT Hub
            let baseUrl = ANSUT_HUB_URL!.replace(/\/+$/, "");
            baseUrl = baseUrl.replace(/\/api\/SendSMS$/i, "").replace(/\/api\/message\/send$/i, "");
            const smsPayload = {
              to: recipient,
              from: "ANSUT",
              text: reportText.substring(0, 1500), // SMS length limit
              username: ANSUT_HUB_USERNAME,
              password: ANSUT_HUB_PASSWORD,
            };

            const smsRes = await fetch(`${baseUrl}/api/SendSMS`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(smsPayload),
            });

            const smsText = await smsRes.text();
            if (!smsRes.ok) {
              throw new Error(`SMS gateway error [${smsRes.status}]: ${smsText}`);
            }
            console.log(`[REPORT] SMS sent to ${recipient}`);
          } else {
            console.log(`[REPORT] No gateway configured, skipping ${recipient}`);
          }

          // Audit trail
          await supabase.from("audit_trail").insert({
            table_name: "report_schedules",
            record_id: schedule.id,
            action: "REPORT_SENT",
            changed_by: schedule.user_id,
            new_values: {
              recipient,
              format: schedule.format,
              screens,
              kpi_count: (kpis ?? []).length,
              sent_at: now.toISOString(),
              delivery_method: isEmail ? "email" : isPhone ? "sms" : "skipped",
            },
          });

          sent++;
        } catch (err) {
          errors.push(`${recipient}: ${(err as Error).message}`);
        }
      }

      const nextRun = computeNextRun(now, schedule.frequency);
      await supabase
        .from("report_schedules")
        .update({
          last_run_at: now.toISOString(),
          next_run_at: nextRun.toISOString(),
        })
        .eq("id", schedule.id);
    }

    return new Response(
      JSON.stringify({
        result: {
          message: `${sent} rapport(s) envoyé(s)`,
          sent,
          totalSchedules: schedules.length,
          errors: errors.length > 0 ? errors : undefined,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("send-scheduled-reports error:", e);
    return new Response(
      JSON.stringify({ error: { code: "INTERNAL", message: (e as Error).message } }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function isDueForRun(lastRun: Date, frequency: string, now: Date): boolean {
  const diffMs = now.getTime() - lastRun.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  switch (frequency) {
    case "daily": return diffHours >= 23;
    case "weekly": return diffHours >= 167;
    case "monthly": return diffHours >= 720;
    default: return diffHours >= 167;
  }
}

function computeNextRun(from: Date, frequency: string): Date {
  const next = new Date(from);
  switch (frequency) {
    case "daily": next.setDate(next.getDate() + 1); break;
    case "weekly": next.setDate(next.getDate() + 7); break;
    case "monthly": next.setMonth(next.getMonth() + 1); break;
  }
  next.setHours(8, 0, 0, 0);
  return next;
}

interface KpiRow {
  screen: string;
  kpi_code: string;
  kpi_label: string;
  value_num: number | null;
  unit: string;
  status: string;
  target_num: number | null;
}

function generateTextReport(name: string, screens: string[], kpis: KpiRow[]): string {
  const statusEmoji: Record<string, string> = { green: "🟢", orange: "🟠", red: "🔴", neutral: "⚪" };
  let report = `📊 ${name}\nDate: ${new Date().toLocaleDateString("fr-FR")}\n\n`;
  const byScreen: Record<string, KpiRow[]> = {};
  for (const kpi of kpis) {
    if (!byScreen[kpi.screen]) byScreen[kpi.screen] = [];
    byScreen[kpi.screen].push(kpi);
  }
  for (const screen of screens) {
    const screenKpis = byScreen[screen] ?? [];
    report += `═══ ${screen.toUpperCase()} ═══\n`;
    const redKpis = screenKpis.filter((k) => k.status === "red");
    if (redKpis.length > 0) report += `⚠️ ${redKpis.length} indicateur(s) critique(s)\n`;
    for (const kpi of screenKpis) {
      const emoji = statusEmoji[kpi.status] || "⚪";
      const val = kpi.value_num != null ? `${kpi.value_num}${kpi.unit}` : "N/D";
      const target = kpi.target_num != null ? ` (cible: ${kpi.target_num}${kpi.unit})` : "";
      report += `  ${emoji} ${kpi.kpi_label}: ${val}${target}\n`;
    }
    report += "\n";
  }
  report += `---\nRapport automatique - Cockpit ANSUT`;
  return report;
}

function generateHtmlReport(name: string, screens: string[], kpis: KpiRow[]): string {
  const statusColor: Record<string, string> = {
    green: "#22c55e", orange: "#f59e0b", red: "#ef4444", neutral: "#9ca3af",
  };

  const byScreen: Record<string, KpiRow[]> = {};
  for (const kpi of kpis) {
    if (!byScreen[kpi.screen]) byScreen[kpi.screen] = [];
    byScreen[kpi.screen].push(kpi);
  }

  let html = `
  <div style="font-family:Arial,sans-serif;max-width:700px;margin:0 auto;padding:20px;">
    <div style="background:#1a1a2e;color:white;padding:20px;border-radius:8px 8px 0 0;">
      <h1 style="margin:0;font-size:20px;">📊 ${name}</h1>
      <p style="margin:5px 0 0;font-size:13px;opacity:0.8;">
        Généré le ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR")}
      </p>
    </div>
    <div style="border:1px solid #e5e7eb;border-top:0;padding:20px;border-radius:0 0 8px 8px;">`;

  for (const screen of screens) {
    const screenKpis = byScreen[screen] ?? [];
    const redCount = screenKpis.filter((k) => k.status === "red").length;

    html += `<h2 style="border-bottom:2px solid #1a1a2e;padding-bottom:8px;margin-top:24px;">${screen.toUpperCase()}</h2>`;

    if (redCount > 0) {
      html += `<p style="color:#ef4444;font-weight:bold;">⚠️ ${redCount} indicateur(s) critique(s)</p>`;
    }

    html += `<table style="width:100%;border-collapse:collapse;font-size:13px;">
      <tr style="background:#f3f4f6;">
        <th style="text-align:left;padding:8px;border:1px solid #e5e7eb;">Indicateur</th>
        <th style="text-align:center;padding:8px;border:1px solid #e5e7eb;">Valeur</th>
        <th style="text-align:center;padding:8px;border:1px solid #e5e7eb;">Cible</th>
        <th style="text-align:center;padding:8px;border:1px solid #e5e7eb;">Statut</th>
      </tr>`;

    for (const kpi of screenKpis) {
      const color = statusColor[kpi.status] || "#9ca3af";
      const val = kpi.value_num != null ? `${kpi.value_num} ${kpi.unit}` : "N/D";
      const target = kpi.target_num != null ? `${kpi.target_num} ${kpi.unit}` : "—";
      html += `<tr>
        <td style="padding:6px 8px;border:1px solid #e5e7eb;">${kpi.kpi_label}</td>
        <td style="padding:6px 8px;border:1px solid #e5e7eb;text-align:center;font-weight:bold;">${val}</td>
        <td style="padding:6px 8px;border:1px solid #e5e7eb;text-align:center;">${target}</td>
        <td style="padding:6px 8px;border:1px solid #e5e7eb;text-align:center;">
          <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${color};"></span>
        </td>
      </tr>`;
    }
    html += `</table>`;
  }

  html += `
      <hr style="margin-top:30px;border-color:#e5e7eb;">
      <p style="font-size:11px;color:#9ca3af;text-align:center;">
        Rapport généré automatiquement par le Cockpit de Pilotage ANSUT
      </p>
    </div>
  </div>`;

  return html;
}
