import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { LeadAiAnalysisResponse, LeadAiIntelligenceUpdate, normalizeLeadAiResponse } from "@/lib/ai/lead-intelligence";
import { Lead } from "@/types/lead";

const getMockAnalysis = (lead: Partial<Lead> | null | undefined): LeadAiAnalysisResponse => {
  const service = lead?.service_required || "Digital Services";
  const reqs = (lead?.requirements || "").toLowerCase();
  const budget = Number(lead?.budget) || 0;

  let lead_score = "Warm";
  let customer_intent = "Medium";
  let estimated_value = budget > 0 ? `$${budget.toLocaleString()}` : "$5,000";
  let recommended_service = service;
  let recommended_action = "Schedule a brief discovery call to map client expectations.";
  let risk_notes = "Requires standard service level alignment.";
  let priority = "Medium";
  let requirement_summary = lead?.requirements || "Client requires digital agency services.";

  if (reqs.includes("automate") || reqs.includes("crm") || service.includes("CRM")) {
    lead_score = "Hot";
    customer_intent = "High";
    priority = "High";
    recommended_action = "Schedule a technical discovery call to review workflow constraints.";
    risk_notes = "Requires strict data security checks for system logs.";
    requirement_summary = lead?.requirements || "High intent client looking to automate support workflows.";
  } else if (reqs.includes("security") || reqs.includes("rebuild") || budget >= 25000) {
    lead_score = "Hot";
    customer_intent = "High";
    priority = "High";
    recommended_action = "Send enterprise capability deck and schedule executive introductory meet.";
    risk_notes = "Demands advanced encryption standards and low latency targets.";
    requirement_summary = lead?.requirements || "Enterprise scale prospect. Security and scalability are primary values.";
  } else if (budget > 0 && budget < 3000) {
    lead_score = "Cold";
    customer_intent = "Low";
    priority = "Low";
    recommended_action = "Propose a standard entry-level service package.";
    risk_notes = "Extremely tight budget constraints. Keep support overhead low.";
    requirement_summary = lead?.requirements || "Low budget request for starter services.";
  }

  return {
    lead_score,
    customer_intent,
    requirement_summary,
    estimated_value,
    recommended_service,
    recommended_action,
    risk_notes,
    priority,
  };
};

export async function POST(request: NextRequest) {
  try {
    const { leadId, leadData } = await request.json();

    if (!leadId) {
      return NextResponse.json({ error: "Missing leadId" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    const isDemoMode = !apiKey || apiKey.trim() === "";

    let analysis: LeadAiAnalysisResponse | null = null;

    if (isDemoMode) {
      // Demo AI mode: Use mock data generator
      const sourceData = leadData || {};
      analysis = getMockAnalysis(sourceData);
    } else {
      // Real OpenAI API mode
      const openai = new OpenAI({ apiKey });
      const prompt = `
        Analyze this inbound agency lead.
        
        Client Name: ${leadData.full_name || "Unknown"}
        Company: ${leadData.company || "Unknown"}
        Email: ${leadData.email || "Unknown"}
        Phone: ${leadData.phone || "Unknown"}
        Service Required: ${leadData.service_required || "Unknown"}
        Requirements: ${leadData.requirements || "None provided"}
        Budget: ${leadData.budget ? `$${leadData.budget}` : "Unknown"}
        Source: ${leadData.source || "Website"}

        Provide your assessment as a valid JSON object. Do not include any markdown backticks or formatting outside the JSON structure.
        
        The JSON object must contain exactly these fields:
        {
          "lead_score": "Hot" | "Warm" | "Cold",
          "customer_intent": "High" | "Medium" | "Low",
          "requirement_summary": "A concise summary of client goals",
          "estimated_value": "Short text detailing value evaluation, e.g. '$15,000'",
          "recommended_service": "Service title recommended for proposal",
          "recommended_action": "Clear next action for staff to take",
          "risk_notes": "Identified delivery risks, compliance challenges, or budget alerts",
          "priority": "High" | "Medium" | "Low"
        }
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are an experienced digital agency sales assistant. You analyze client requirements, score lead quality, and structure recommendations.",
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
      });

      const text = response.choices[0]?.message?.content || "{}";
      try {
        const parsed = JSON.parse(text) as LeadAiAnalysisResponse;
        analysis = parsed;
      } catch (error) {
        console.error("Malformed AI JSON response:", text);
        analysis = getMockAnalysis(leadData);
      }
    }

    if (!analysis) {
      throw new Error("AI response could not be produced.");
    }

    const validatedAnalysis: LeadAiIntelligenceUpdate = normalizeLeadAiResponse(analysis, leadData);

    // Save to database if Supabase is configured
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const isSupabase = !!(url && anon && !url.includes("placeholder-url"));

    if (isSupabase) {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("leads")
        .update(validatedAnalysis)
        .eq("id", leadId)
        .select()
        .single();
      if (error) {
        console.error("Database save failed in API route:", error);
      } else {
        return NextResponse.json({
          success: true,
          lead: data,
          demoMode: isDemoMode,
        });
      }
    }

    // In demo mode or if database save was skipped, return the validated analysis to be saved client-side
    return NextResponse.json({
      success: true,
      analysis: validatedAnalysis,
      demoMode: isDemoMode,
    });
  } catch (err: unknown) {
    console.error(err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
