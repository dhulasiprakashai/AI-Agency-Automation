import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const isSupabase = !!(url && anon && !url.includes("placeholder-url"));

    if (!isSupabase) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 404 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("proposals")
      .select(`
        *,
        leads:lead_id (
          full_name,
          company,
          service_required,
          requirements
        )
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Proposal not found" }, { status: 404 });

    const formatted = {
      ...data,
      client_name: data.leads?.full_name,
      company_name: data.leads?.company,
      service_required: data.leads?.service_required,
    };

    return NextResponse.json(formatted);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || "Failed to fetch proposal" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const isSupabase = !!(url && anon && !url.includes("placeholder-url"));

    if (!isSupabase) {
      return NextResponse.json({ success: true, message: "Demo mode bypass" });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("proposals")
      .update(body)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || "Failed to update proposal" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const isSupabase = !!(url && anon && !url.includes("placeholder-url"));

    if (!isSupabase) {
      return NextResponse.json({ success: true, message: "Demo mode bypass" });
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("proposals")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || "Failed to delete proposal" }, { status: 500 });
  }
}
