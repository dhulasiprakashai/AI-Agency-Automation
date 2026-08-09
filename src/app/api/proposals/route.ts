import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const isSupabase = !!(url && anon && !url.includes("placeholder-url"));

    if (!isSupabase) {
      return NextResponse.json([]); // Return empty list for API in demo mode (frontend will use localStorage)
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("proposals")
      .select(`
        *,
        leads:lead_id (
          full_name,
          company,
          service_required
        )
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const formatted = (data || []).map((p: any) => ({
      ...p,
      client_name: p.leads?.full_name,
      company_name: p.leads?.company,
      service_required: p.leads?.service_required,
    }));

    return NextResponse.json(formatted);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || "Failed to fetch proposals" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { lead_id, title, content, status } = body;

    // Server-side validation
    if (!lead_id) return NextResponse.json({ error: "Missing lead_id" }, { status: 400 });
    if (!title || title.trim().length === 0) return NextResponse.json({ error: "Missing proposal title" }, { status: 400 });
    if (!content || content.trim().length === 0) return NextResponse.json({ error: "Missing proposal content" }, { status: 400 });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const isSupabase = !!(url && anon && !url.includes("placeholder-url"));

    if (!isSupabase) {
      return NextResponse.json({ success: true, message: "Demo mode bypass" });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("proposals")
      .insert([{
        lead_id,
        title,
        content,
        status: status || "Draft",
        ai_generated: body.ai_generated || false,
        ai_model: body.ai_model || null,
        generated_at: body.generated_at || null,
      }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || "Failed to create proposal" }, { status: 500 });
  }
}
