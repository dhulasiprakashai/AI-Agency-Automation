import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateLead } from "@/lib/validations/lead";
import { AutomationEngine } from "@/lib/automation/engine";

export const dynamic = "force-dynamic";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export async function GET() {
  const urlRaw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const url = urlRaw && !urlRaw.startsWith("http") ? `https://${urlRaw}.supabase.co` : urlRaw;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const leadData = {
    full_name: "Bruce Wayne",
    company: "Wayne Enterprises",
    email: "bwayne@waynecorp.com",
    phone: "5559991111",
    service_required: "Website Development",
    requirements: "Rebuild corporate portal",
    budget: 45000,
    source: "Database Diagnostic Test via GET",
    status: "New",
    lead_score: "Warm"
  };

  let serviceResult = null;
  let anonResult = null;

  if (serviceKey && url) {
    const supabaseService = createSupabaseClient(url, serviceKey);
    try {
      const { data, error } = await supabaseService
        .from("leads")
        .insert([leadData])
        .select();
      if (error) serviceResult = { success: false, error };
      else serviceResult = { success: true, data };
    } catch (e: any) {
      serviceResult = { success: false, exception: e.message };
    }
  }

  if (anonKey && url) {
    const supabaseAnon = createSupabaseClient(url, anonKey);
    try {
      const { data, error } = await supabaseAnon
        .from("leads")
        .insert([leadData])
        .select();
      if (error) anonResult = { success: false, error };
      else anonResult = { success: true, data };
    } catch (e: any) {
      anonResult = { success: false, exception: e.message };
    }
  }

  return NextResponse.json({
    ok: true,
    service: "pabbly-webhook",
    url,
    serviceResult,
    anonResult
  });
}

export async function POST(req: NextRequest) {
  try {
    let payload;
    try {
      payload = await req.json();
    } catch (parseErr) {
      console.error("[Pabbly Webhook] Invalid JSON payload:", parseErr);
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    console.log("[Pabbly Webhook] Inbound payload received safely:", JSON.stringify(payload, null, 2));

    // Validate required lead fields
    const errors = validateLead(payload);
    if (Object.keys(errors).length > 0) {
      console.warn("[Pabbly Webhook] Validation failed:", errors);
      return NextResponse.json({ error: "Validation failed", details: errors }, { status: 400 });
    }

    const { full_name, company, email, phone, service_required, requirements, budget, source } = payload;

    // Check if Supabase is configured
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const isSupabase = !!(url && anon && !url.includes("placeholder-url"));

    let newLead;
    if (isSupabase) {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("leads")
        .insert([{
          full_name,
          company: company || null,
          email,
          phone: phone || null,
          service_required,
          requirements: requirements || null,
          budget: budget ? Number(budget) : null,
          source: source || "Pabbly Webhook",
          status: "New",
          lead_score: "Warm"
        }])
        .select()
        .single();

      if (error) {
        console.error("[Pabbly Webhook] Supabase insert failed:", error);
        throw error;
      }
      newLead = data;
      console.log("[Pabbly Webhook] Lead successfully inserted into Supabase:", newLead.id);
    } else {
      // Fallback/Mock Mode (mostly for test environments without DB)
      newLead = {
        id: `lead-mock-${Date.now()}`,
        full_name,
        company: company || null,
        email,
        phone: phone || null,
        service_required,
        requirements: requirements || null,
        budget: budget ? Number(budget) : null,
        source: source || "Pabbly Webhook",
        status: "New",
        lead_score: "Warm",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      console.log("[Pabbly Webhook] Running in demo/mock mode. Created mock lead:", newLead);
    }

    // Dynamic fetch patching to support relative URLs in background tasks
    const origin = req.nextUrl.origin;
    const rawFetch = (global.fetch as any).__originalFetch || global.fetch;
    const patchedFetch = function (this: any, input: RequestInfo | URL, init?: RequestInit) {
      if (typeof input === "string" && input.startsWith("/")) {
        return rawFetch.call(this, `${origin}${input}`, init);
      }
      if (input instanceof URL && input.pathname.startsWith("/")) {
        return rawFetch.call(this, new URL(`${origin}${input.pathname}${input.search}`), init);
      }
      return rawFetch.call(this, input, init);
    };
    (patchedFetch as any).__originalFetch = rawFetch;
    (patchedFetch as any).__isPatched = true;
    global.fetch = patchedFetch;

    // Trigger automation engine asynchronously to avoid blocking the webhook response and deadlocking single-threaded dev servers
    AutomationEngine.trigger("Lead Created", newLead)
      .then(runs => {
        console.log(`[Pabbly Webhook] Automation triggered. Runs processed: ${runs.length}`);
      })
      .catch(autoErr => {
        console.error("[Pabbly Webhook] Automation trigger failed in background:", autoErr);
      });

    return NextResponse.json({
      success: true,
      message: "Lead created and automation triggered successfully",
      lead: newLead
    });
  } catch (err: any) {
    console.error("[Pabbly Webhook] Error processing request:", err);
    return NextResponse.json({ error: "Internal server error", message: err.message }, { status: 500 });
  }
}

