import { Lead, LeadScore } from "@/types/lead";

export type LeadAiPriority = "High" | "Medium" | "Low";
export type LeadAiIntent = "High" | "Medium" | "Low";

export interface LeadAiAnalysisResponse {
  lead_score?: string | null;
  customer_intent?: string | null;
  requirement_summary?: string | null;
  estimated_value?: string | null;
  recommended_service?: string | null;
  recommended_action?: string | null;
  risk_notes?: string | null;
  priority?: string | null;
}

export interface LeadAiIntelligenceUpdate {
  ai_lead_score: LeadScore;
  ai_customer_intent: LeadAiIntent | null;
  ai_summary: string;
  ai_estimated_value: string | null;
  ai_recommended_service: string | null;
  ai_recommended_action: string;
  ai_risk_notes: string;
  ai_priority: LeadAiPriority | null;
  ai_analyzed_at: string;
}

export interface LeadAiIntelligenceSummary {
  score: LeadScore;
  intent: LeadAiIntent | null;
  priority: LeadAiPriority | null;
  recommendedAction: string;
  recommendedService: string | null;
  summary: string;
  riskNotes: string;
  estimatedValue: string | null;
}

const VALID_SCORES = new Set<LeadScore>(["Hot", "Warm", "Cold"]);
const VALID_INTENTS = new Set<LeadAiIntent>(["High", "Medium", "Low"]);
const VALID_PRIORITIES = new Set<LeadAiPriority>(["High", "Medium", "Low"]);

const readRequiredText = (value: string | null | undefined, fallback: string): string => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return fallback;
};

const readOptionalText = (value: string | null | undefined): string | null => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
};

export function normalizeLeadAiResponse(
  raw: LeadAiAnalysisResponse | null | undefined,
  leadData: Partial<Lead> | null | undefined
): LeadAiIntelligenceUpdate {
  const fallbackLead = leadData ?? {};

  const normalizedScore = VALID_SCORES.has(raw?.lead_score as LeadScore)
    ? (raw?.lead_score as LeadScore)
    : "Warm";

  const normalizedIntent = VALID_INTENTS.has(raw?.customer_intent as LeadAiIntent)
    ? (raw?.customer_intent as LeadAiIntent)
    : "Medium";

  const normalizedPriority = VALID_PRIORITIES.has(raw?.priority as LeadAiPriority)
    ? (raw?.priority as LeadAiPriority)
    : "Medium";

  const recommendedService = readOptionalText(raw?.recommended_service) ?? fallbackLead.service_required ?? null;

  return {
    ai_lead_score: normalizedScore,
    ai_customer_intent: normalizedIntent,
    ai_summary: readRequiredText(raw?.requirement_summary, fallbackLead.requirements ?? "AI analysis completed."),
    ai_estimated_value: readOptionalText(raw?.estimated_value) ?? readOptionalText(fallbackLead.ai_estimated_value as string | null | undefined) ?? null,
    ai_recommended_service: recommendedService,
    ai_recommended_action: readRequiredText(raw?.recommended_action, "Schedule discovery call."),
    ai_risk_notes: readRequiredText(raw?.risk_notes, "No major risks identified."),
    ai_priority: normalizedPriority,
    ai_analyzed_at: new Date().toISOString(),
  };
}

export function summarizeLeadIntelligence(update: LeadAiIntelligenceUpdate): LeadAiIntelligenceSummary {
  return {
    score: update.ai_lead_score,
    intent: update.ai_customer_intent,
    priority: update.ai_priority,
    recommendedAction: update.ai_recommended_action,
    recommendedService: update.ai_recommended_service,
    summary: update.ai_summary,
    riskNotes: update.ai_risk_notes,
    estimatedValue: update.ai_estimated_value,
  };
}
