import { createClient as createBrowserClient } from "./client";
import { Lead, LeadInput } from "@/types/lead";

const LOCAL_STORAGE_KEY = "ai-agency-leads-db";

export const isSupabaseConfigured = (): boolean => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return !!(url && anon && !url.includes("placeholder-url"));
};

const DEFAULT_LEADS: Lead[] = [
  {
    id: "lead-1",
    full_name: "Sarah Connor",
    company: "Cyberdyne Systems",
    email: "sconnor@cyberdyne.com",
    phone: "+1 (555) 123-4567",
    service_required: "CRM Automation",
    requirements: "Need to automate customer service workflows and coordinate terminal diagnostics logging.",
    budget: 15000,
    source: "Website",
    status: "Qualified",
    lead_score: "Hot",
    ai_summary: "High intent client looking to automate support workflows. Budget is validated.",
    recommended_action: "Schedule technical discovery call to review workflow constraints.",
    created_at: "2026-07-30T10:00:00Z",
    updated_at: "2026-07-30T10:00:00Z",
    ai_lead_score: "Hot",
    ai_customer_intent: "High",
    ai_estimated_value: "$15,000",
    ai_recommended_service: "CRM Automation & Workflows",
    ai_recommended_action: "Schedule technical discovery call to review workflow constraints.",
    ai_risk_notes: "Requires strict data security checks for system logs.",
    ai_priority: "High",
    ai_analyzed_at: "2026-07-30T10:05:00Z",
  },
  {
    id: "lead-2",
    full_name: "Bruce Wayne",
    company: "Wayne Enterprises",
    email: "bwayne@waynecorp.com",
    phone: "+1 (555) 999-1111",
    service_required: "Website Development",
    requirements: "Rebuild the Wayne Enterprises corporate portal with advanced security and global CDN replication.",
    budget: 45000,
    source: "Referral",
    status: "New",
    lead_score: "Hot",
    ai_summary: "Enterprise scale prospect. Budget exceeds target requirements. Security and scalability are primary values.",
    recommended_action: "Send enterprise capability deck and schedule executive introductory meet.",
    created_at: "2026-07-30T09:12:00Z",
    updated_at: "2026-07-30T09:12:00Z",
    ai_lead_score: "Hot",
    ai_customer_intent: "High",
    ai_estimated_value: "$45,000",
    ai_recommended_service: "Website Development & Cloud Infrastructure",
    ai_recommended_action: "Send enterprise capability deck and schedule executive introductory meet.",
    ai_risk_notes: "Demands advanced encryption standards and low latency targets.",
    ai_priority: "High",
    ai_analyzed_at: "2026-07-30T09:15:00Z",
  },
  {
    id: "lead-3",
    full_name: "Peter Parker",
    company: "Daily Bugle",
    email: "pparker@dailybugle.com",
    phone: "+1 (555) 888-2222",
    service_required: "SEO",
    requirements: "Optimize photography review articles and increase local search discoverability.",
    budget: 2500,
    source: "Google Search",
    status: "Contacted",
    lead_score: "Warm",
    ai_summary: "Freelancer looking to expand reach. Low budget but good keyword opportunity.",
    recommended_action: "Propose a standard SEO starter campaign package.",
    created_at: "2026-07-29T14:30:00Z",
    updated_at: "2026-07-29T14:30:00Z",
    ai_lead_score: "Warm",
    ai_customer_intent: "Medium",
    ai_estimated_value: "$2,500",
    ai_recommended_service: "SEO & Digital Strategy",
    ai_recommended_action: "Propose a standard SEO starter campaign package.",
    ai_risk_notes: "Extremely tight budget constraints. Client might demand high-touch support.",
    ai_priority: "Medium",
    ai_analyzed_at: "2026-07-29T14:35:00Z",
  },
  {
    id: "lead-4",
    full_name: "Tony Stark",
    company: "Stark Industries",
    email: "tstark@stark.com",
    phone: "+1 (555) 300-3000",
    service_required: "CRM Automation",
    requirements: "Migrate legacy supplier databases to a modern CRM and integrate real-time supply chain alerts.",
    budget: 75000,
    source: "Direct",
    status: "Proposal Sent",
    lead_score: "Hot",
    ai_summary: "Mega budget prospect. Needs full database migration and complex system integrations.",
    recommended_action: "Review proposal timeline with integration team.",
    created_at: "2026-07-28T11:05:00Z",
    updated_at: "2026-07-28T11:45:00Z",
    ai_lead_score: "Hot",
    ai_customer_intent: "High",
    ai_estimated_value: "$75,000",
    ai_recommended_service: "CRM Migration & Integrations",
    ai_recommended_action: "Review proposal timeline with integration team.",
    ai_risk_notes: "Complex data structures and legacy software support required.",
    ai_priority: "High",
    ai_analyzed_at: "2026-07-28T11:40:00Z",
  },
  {
    id: "lead-5",
    full_name: "Clark Kent",
    company: "Daily Planet",
    email: "ckent@dailyplanet.com",
    phone: "+1 (555) 777-3333",
    service_required: "Branding",
    requirements: "Refresh our journalism portal logo and establish modern brand styling rules.",
    budget: 8000,
    source: "LinkedIn",
    status: "Negotiation",
    lead_score: "Cold",
    ai_summary: "Moderate intent. Slow decision-making loop due to editorial boards.",
    recommended_action: "Offer a revised pricing proposal for the logo styling package.",
    created_at: "2026-07-27T08:20:00Z",
    updated_at: "2026-07-29T16:15:00Z",
    ai_lead_score: "Cold",
    ai_customer_intent: "Low",
    ai_estimated_value: "$8,000",
    ai_recommended_service: "Branding Design Refresh",
    ai_recommended_action: "Offer a revised pricing proposal for the logo styling package.",
    ai_risk_notes: "Editorial approvals could delay milestones.",
    ai_priority: "Low",
    ai_analyzed_at: "2026-07-29T16:20:00Z",
  },
  {
    id: "lead-6",
    full_name: "Barry Allen",
    company: "S.T.A.R. Labs",
    email: "ballen@starlabs.org",
    phone: "+1 (555) 555-8888",
    service_required: "Website Development",
    requirements: "Need a speed-optimized portal to publish real-time particle accelerator telemetry data.",
    budget: 12000,
    source: "Referral",
    status: "Qualified",
    lead_score: "Warm",
    ai_summary: "Scientific data sharing application. Highly technical requirements focusing on load speeds.",
    recommended_action: "Propose custom static site build (Next.js/SSG) for hyper-fast response rates.",
    created_at: "2026-07-26T15:40:00Z",
    updated_at: "2026-07-28T10:00:00Z",
    ai_lead_score: "Warm",
    ai_customer_intent: "High",
    ai_estimated_value: "$12,000",
    ai_recommended_service: "High-Performance Portal Development",
    ai_recommended_action: "Propose custom static site build (Next.js/SSG) for hyper-fast response rates.",
    ai_risk_notes: "Real-time telemetry ingestion speeds require careful API planning.",
    ai_priority: "High",
    ai_analyzed_at: "2026-07-28T10:05:00Z",
  },
  {
    id: "lead-7",
    full_name: "Diana Prince",
    company: "Louvre Museum",
    email: "dprince@louvre.fr",
    phone: "+33 1 40 20 50 50",
    service_required: "Content Creation",
    requirements: "Produce digital storytelling articles and premium social videos to promote our classical antiquities collections.",
    budget: 6000,
    source: "Social Media",
    status: "Contacted",
    lead_score: "Warm",
    ai_summary: "Museum marketing team. Values creative copy and premium imagery.",
    recommended_action: "Send sample content creation portfolios focusing on heritage sites.",
    created_at: "2026-07-25T13:10:00Z",
    updated_at: "2026-07-25T13:10:00Z",
    ai_lead_score: "Warm",
    ai_customer_intent: "Medium",
    ai_estimated_value: "$6,000",
    ai_recommended_service: "Digital Content Storytelling",
    ai_recommended_action: "Send sample content creation portfolios focusing on heritage sites.",
    ai_risk_notes: "Historical accuracy and visual rights management need alignment.",
    ai_priority: "Medium",
    ai_analyzed_at: "2026-07-25T13:15:00Z",
  },
  {
    id: "lead-8",
    full_name: "Arthur Curry",
    company: "Atlantis Seafood",
    email: "acurry@atlantisseafood.com",
    phone: "+1 (555) 222-7777",
    service_required: "Google Ads",
    requirements: "Launch targeted ads campaigns to promote national seafood distribution networks.",
    budget: 4000,
    source: "Google Search",
    status: "Won",
    lead_score: "Cold",
    ai_summary: "Straightforward marketing requirements. Deal closed quickly.",
    recommended_action: "Set up and kick off the Google Ads ad manager campaign.",
    created_at: "2026-07-24T09:00:00Z",
    updated_at: "2026-07-26T11:00:00Z",
    ai_lead_score: "Cold",
    ai_customer_intent: "Low",
    ai_estimated_value: "$4,000",
    ai_recommended_service: "Google Search Ads Management",
    ai_recommended_action: "Set up and kick off the Google Ads ad manager campaign.",
    ai_risk_notes: "Seasonal query demand fluctuations.",
    ai_priority: "Low",
    ai_analyzed_at: "2026-07-26T11:05:00Z",
  },
  {
    id: "lead-9",
    full_name: "Hal Jordan",
    company: "Ferris Aircraft",
    email: "hjordan@ferrisair.com",
    phone: "+1 (555) 444-9999",
    service_required: "Social Media Marketing",
    requirements: "Manage and grow our recruitment feeds on Twitter and LinkedIn targeting aerospace engineers.",
    budget: 9500,
    source: "LinkedIn",
    status: "Lost",
    lead_score: "Warm",
    ai_summary: "Prospect was looking for niche aviation recruiters, not general agency marketing.",
    recommended_action: "Archive lead. Follow up next quarter for general brand marketing support.",
    created_at: "2026-07-23T10:50:00Z",
    updated_at: "2026-07-25T14:00:00Z",
    ai_lead_score: "Warm",
    ai_customer_intent: "Medium",
    ai_estimated_value: "$9,500",
    ai_recommended_service: "Social Media Recruitment Strategy",
    ai_recommended_action: "Archive lead. Follow up next quarter for general brand marketing support.",
    ai_risk_notes: "Core needs diverged from standard agency marketing capabilities.",
    ai_priority: "Low",
    ai_analyzed_at: "2026-07-23T11:00:00Z",
  },
  {
    id: "lead-10",
    full_name: "Selina Kyle",
    company: "Gotham Antiques",
    email: "skyle@gothamantiques.com",
    phone: "+1 (555) 777-8888",
    service_required: "Branding",
    requirements: "Establish a dark, mysterious, and luxury visual branding identity for a high-end antique shop.",
    budget: 5000,
    source: "Website",
    status: "Contacted",
    lead_score: "Warm",
    ai_summary: "High-end visual branding requirements. Values aesthetic uniqueness.",
    recommended_action: "Schedule mood-board discovery meet.",
    created_at: "2026-07-22T16:10:00Z",
    updated_at: "2026-07-22T16:10:00Z",
    ai_lead_score: "Warm",
    ai_customer_intent: "High",
    ai_estimated_value: "$5,000",
    ai_recommended_service: "Bespoke Brand Identity",
    ai_recommended_action: "Schedule mood-board discovery meet.",
    ai_risk_notes: "Highly subjective design criteria.",
    ai_priority: "Medium",
    ai_analyzed_at: "2026-07-22T16:15:00Z",
  }
];

const getLocalLeads = (): Lead[] => {
  if (typeof window === "undefined") return DEFAULT_LEADS;
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_LEADS));
    return DEFAULT_LEADS;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return DEFAULT_LEADS;
  }
};

const saveLocalLeads = (leads: Lead[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(leads));
  }
};

// CRUD implementation
export async function getLeads(): Promise<Lead[]> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  } else {
    return [...getLocalLeads()].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }
}

export async function getLeadById(id: string): Promise<Lead | null> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  } else {
    const leads = getLocalLeads();
    return leads.find((l) => l.id === id) || null;
  }
}

export async function createLead(input: LeadInput): Promise<Lead> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("leads")
      .insert([input])
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const leads = getLocalLeads();
    const newLead: Lead = {
      ...input,
      id: input.id || `lead-${Date.now()}`,
      lead_score: input.lead_score || null,
      ai_summary: input.ai_summary || "AI analysis pending. Click 'Analyze Lead' in Phase 3 to begin.",
      recommended_action: input.recommended_action || "Schedule a brief discovery call to map exact needs.",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      budget: input.budget ? Number(input.budget) : undefined,
    };
    leads.push(newLead);
    saveLocalLeads(leads);
    return newLead;
  }
}

export async function updateLead(id: string, updates: Partial<LeadInput>): Promise<Lead> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("leads")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const leads = getLocalLeads();
    const index = leads.findIndex((l) => l.id === id);
    if (index === -1) throw new Error("Lead not found");
    const updatedLead: Lead = {
      ...leads[index],
      ...updates,
      updated_at: new Date().toISOString(),
      budget: updates.budget !== undefined ? (updates.budget ? Number(updates.budget) : undefined) : leads[index].budget,
    };
    leads[index] = updatedLead;
    saveLocalLeads(leads);
    return updatedLead;
  }
}

export async function deleteLead(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { error } = await supabase
      .from("leads")
      .delete()
      .eq("id", id);
    if (error) throw error;
    return true;
  } else {
    const leads = getLocalLeads();
    const filtered = leads.filter((l) => l.id !== id);
    if (filtered.length === leads.length) return false;
    saveLocalLeads(filtered);
    return true;
  }
}
