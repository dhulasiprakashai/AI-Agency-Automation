export type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Proposal Sent"
  | "Negotiation"
  | "Won"
  | "Lost";

export type LeadScore = "Hot" | "Warm" | "Cold" | null;

export interface Lead {
  id: string;
  full_name: string;
  company?: string;
  email: string;
  phone?: string;
  service_required: string;
  requirements?: string;
  budget?: number;
  source?: string;
  status: LeadStatus;
  lead_score: LeadScore;
  ai_summary?: string;
  recommended_action?: string;
  created_at: string;
  updated_at: string;
  
  // Phase 3 AI Analysis fields
  ai_lead_score?: LeadScore;
  ai_customer_intent?: "High" | "Medium" | "Low" | null;
  ai_estimated_value?: "High" | "Medium" | "Low" | string | null;
  ai_recommended_service?: string | null;
  ai_recommended_action?: string;
  ai_risk_notes?: string;
  ai_priority?: "High" | "Medium" | "Low" | null;
  ai_analyzed_at?: string;
}

export type LeadInput = Omit<
  Lead,
  | "id"
  | "created_at"
  | "updated_at"
  | "ai_summary"
  | "recommended_action"
  | "lead_score"
  | "ai_lead_score"
  | "ai_customer_intent"
  | "ai_estimated_value"
  | "ai_recommended_service"
  | "ai_recommended_action"
  | "ai_risk_notes"
  | "ai_priority"
  | "ai_analyzed_at"
> & {
  id?: string;
  lead_score?: LeadScore;
  ai_summary?: string;
  recommended_action?: string;
  
  ai_lead_score?: LeadScore;
  ai_customer_intent?: "High" | "Medium" | "Low" | null;
  ai_estimated_value?: "High" | "Medium" | "Low" | string | null;
  ai_recommended_service?: string | null;
  ai_recommended_action?: string;
  ai_risk_notes?: string;
  ai_priority?: "High" | "Medium" | "Low" | null;
  ai_analyzed_at?: string;
};

