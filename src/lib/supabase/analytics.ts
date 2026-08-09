import { createClient as createBrowserClient } from "./client";
import { isSupabaseConfigured } from "./leads";
import { AnalyticsOverview, DistributionPoint, ProposalPipelineSummary } from "@/types/analytics";
import { LeadStatus } from "@/types/lead";

export type AnalyticsDateRange = "all" | "today" | "last7" | "last30" | "last90";

export interface AnalyticsFilters {
  dateRange?: AnalyticsDateRange;
  status?: LeadStatus | "all";
  source?: string | "all";
  search?: string;
}

export interface AnalyticsLeadExportRow {
  id: string;
  full_name: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  service_required: string | null;
  source: string | null;
  status: string | null;
  lead_score: string | null;
  ai_lead_score: string | null;
  created_at: string | null;
  updated_at: string | null;
}

const normalizeDate = (value: string | null | undefined): string => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

const getRangeBoundaries = (range: AnalyticsDateRange): { start?: string; end?: string } => {
  if (range === "all") {
    return {};
  }

  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));

  switch (range) {
    case "today":
      return { start: start.toISOString(), end: end.toISOString() };
    case "last7":
      start.setUTCDate(start.getUTCDate() - 6);
      return { start: start.toISOString(), end: end.toISOString() };
    case "last30":
      start.setUTCDate(start.getUTCDate() - 29);
      return { start: start.toISOString(), end: end.toISOString() };
    case "last90":
      start.setUTCDate(start.getUTCDate() - 89);
      return { start: start.toISOString(), end: end.toISOString() };
    default:
      return {};
  }
};

const buildDistribution = (items: Array<Record<string, unknown>>, key: string): DistributionPoint[] => {
  const counts = new Map<string, number>();

  items.forEach((item) => {
    const rawValue = item[key];
    const value = rawValue && String(rawValue).trim() ? String(rawValue) : "Unknown";
    counts.set(value, (counts.get(value) || 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, value: count }))
    .sort((left, right) => right.value - left.value);
};

const getEffectiveLeadScore = (lead: { ai_lead_score?: string | null; lead_score?: string | null }) => {
  const score = lead.ai_lead_score ?? lead.lead_score;
  if (score === "Hot" || score === "Warm" || score === "Cold") {
    return score;
  }
  return null;
};

const escapeSearchValue = (value: string): string =>
  value.replace(/\\/g, "\\\\").replace(/'/g, "''").replace(/%/g, "\\%").replace(/_/g, "\\_");

export async function getAnalyticsLeadRows(filters?: AnalyticsFilters): Promise<AnalyticsLeadExportRow[]> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured for analytics");
  }

  const supabase = createBrowserClient();

  const dateRange = filters?.dateRange ?? "all";
  const status = filters?.status ?? "all";
  const source = filters?.source ?? "all";
  const search = filters?.search?.trim() ?? "";

  const { start, end } = getRangeBoundaries(dateRange);

  let leadQuery = supabase
    .from("leads")
    .select("id, full_name, company, email, phone, service_required, source, status, lead_score, ai_lead_score, created_at, updated_at")
    .order("created_at", { ascending: false });

  if (start) {
    leadQuery = leadQuery.gte("created_at", start);
  }

  if (end) {
    leadQuery = leadQuery.lte("created_at", end);
  }

  if (status !== "all") {
    leadQuery = leadQuery.eq("status", status);
  }

  if (source !== "all") {
    leadQuery = leadQuery.eq("source", source);
  }

  if (search) {
    const pattern = `%${escapeSearchValue(search)}%`;
    leadQuery = leadQuery.or(
      `full_name.ilike.${pattern},company.ilike.${pattern},email.ilike.${pattern},service_required.ilike.${pattern}`
    );
  }

  const { data, error } = await leadQuery;

  if (error) {
    throw error;
  }

  return (data || []) as AnalyticsLeadExportRow[];
}

const csvEscape = (value: string | null | undefined): string => {
  if (value === null || value === undefined) {
    return "";
  }

  const escaped = String(value).replace(/"/g, '""');
  return `"${escaped}"`;
};

export async function exportAnalyticsCsv(filters?: AnalyticsFilters): Promise<string> {
  const rows = await getAnalyticsLeadRows(filters);

  const headers = [
    "id",
    "full_name",
    "company",
    "email",
    "phone",
    "service_required",
    "source",
    "status",
    "lead_score",
    "ai_lead_score",
    "created_at",
    "updated_at",
  ];

  const lines = [headers.join(",")];

  rows.forEach((row) => {
    const line = [
      csvEscape(row.id),
      csvEscape(row.full_name),
      csvEscape(row.company),
      csvEscape(row.email),
      csvEscape(row.phone),
      csvEscape(row.service_required),
      csvEscape(row.source),
      csvEscape(row.status),
      csvEscape(row.lead_score),
      csvEscape(row.ai_lead_score),
      csvEscape(row.created_at),
      csvEscape(row.updated_at),
    ];

    lines.push(line.join(","));
  });

  return lines.join("\r\n");
}

export async function getAnalyticsOverview(filters?: AnalyticsFilters): Promise<AnalyticsOverview> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured for analytics");
  }

  const supabase = createBrowserClient();

  const dateRange = filters?.dateRange ?? "all";
  const status = filters?.status ?? "all";
  const source = filters?.source ?? "all";
  const search = filters?.search?.trim() ?? "";

  const { start, end } = getRangeBoundaries(dateRange);

  let leadQuery = supabase
    .from("leads")
    .select("id, created_at, status, source, lead_score, ai_lead_score")
    .order("created_at", { ascending: true });

  if (start) {
    leadQuery = leadQuery.gte("created_at", start);
  }

  if (end) {
    leadQuery = leadQuery.lte("created_at", end);
  }

  if (status !== "all") {
    leadQuery = leadQuery.eq("status", status);
  }

  if (source !== "all") {
    leadQuery = leadQuery.eq("source", source);
  }

  if (search) {
    const pattern = `%${escapeSearchValue(search)}%`;
    leadQuery = leadQuery.or(
      `full_name.ilike.${pattern},company.ilike.${pattern},email.ilike.${pattern},service_required.ilike.${pattern}`
    );
  }

  const { data: leadData, error: leadError } = await leadQuery;

  if (leadError) {
    throw leadError;
  }

  const leads = (leadData || []) as Array<{
    id: string;
    created_at?: string | null;
    status?: string | null;
    source?: string | null;
    lead_score?: string | null;
    ai_lead_score?: string | null;
  }>;

  const shouldFilterProposalsByLead = status !== "all" || source !== "all" || !!search;

  let proposalQuery = supabase
    .from("proposals")
    .select("id, created_at, status, lead_id")
    .order("created_at", { ascending: true });

  if (start) {
    proposalQuery = proposalQuery.gte("created_at", start);
  }

  if (end) {
    proposalQuery = proposalQuery.lte("created_at", end);
  }

  if (shouldFilterProposalsByLead) {
    const leadIds = leads.map((lead) => lead.id).filter(Boolean);
    if (leadIds.length === 0) {
      const proposals: Array<{ created_at?: string | null; status?: string | null }> = [];
      return {
        totalLeads: leads.length,
        hotLeads: leads.filter((lead) => getEffectiveLeadScore(lead) === "Hot").length,
        warmLeads: leads.filter((lead) => getEffectiveLeadScore(lead) === "Warm").length,
        newLeads: leads.filter((lead) => lead.status === "New").length,
        leadTrend: [],
        statusDistribution: [],
        sourceDistribution: [],
        totalProposals: 0,
        proposalStatusDistribution: [],
        proposalTrend: [],
        proposalPipelineSummary: {
          draft: 0,
          ready: 0,
          sent: 0,
          accepted: 0,
          rejected: 0,
          totalPipelineValue: null,
          currency: null,
        },
      };
    }
    proposalQuery = proposalQuery.in("lead_id", leadIds);
  }

  const { data: proposalData, error: proposalError } = await proposalQuery;

  if (proposalError) {
    throw proposalError;
  }

  const proposals = (proposalData || []) as Array<{
    created_at?: string | null;
    status?: string | null;
  }>;

  const points = new Map<string, number>();
  leads.forEach((lead) => {
    const day = normalizeDate(lead.created_at);
    if (!day) return;
    points.set(day, (points.get(day) || 0) + 1);
  });

  const proposalPoints = new Map<string, number>();
  proposals.forEach((proposal) => {
    const day = normalizeDate(proposal.created_at);
    if (!day) return;
    proposalPoints.set(day, (proposalPoints.get(day) || 0) + 1);
  });

  const leadTrend = Array.from(points.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, count]) => ({ date, count }));

  const proposalTrend = Array.from(proposalPoints.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, count]) => ({ date, count }));

  const proposalPipelineSummary: ProposalPipelineSummary = {
    draft: proposals.filter((proposal) => proposal.status === "Draft").length,
    ready: proposals.filter((proposal) => proposal.status === "Ready").length,
    sent: proposals.filter((proposal) => proposal.status === "Sent").length,
    accepted: proposals.filter((proposal) => proposal.status === "Accepted").length,
    rejected: proposals.filter((proposal) => proposal.status === "Rejected").length,
    totalPipelineValue: null,
    currency: null,
  };

  return {
    totalLeads: leads.length,
    hotLeads: leads.filter((lead) => getEffectiveLeadScore(lead) === "Hot").length,
    warmLeads: leads.filter((lead) => getEffectiveLeadScore(lead) === "Warm").length,
    newLeads: leads.filter((lead) => lead.status === "New").length,
    leadTrend,
    statusDistribution: buildDistribution(leads as Array<Record<string, unknown>>, "status"),
    sourceDistribution: buildDistribution(leads as Array<Record<string, unknown>>, "source"),
    totalProposals: proposals.length,
    proposalStatusDistribution: buildDistribution(proposals as Array<Record<string, unknown>>, "status"),
    proposalTrend,
    proposalPipelineSummary,
  };
}

export async function getLeadSourceOptions(): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured for analytics");
  }

  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("leads")
    .select("source")
    .not("source", "is", null)
    .neq("source", "")
    .order("source", { ascending: true });

  if (error) {
    throw error;
  }

  const sourceValues = (data || [])
    .map((item) => String(item.source ?? "").trim())
    .filter((value) => value.length > 0);

  return Array.from(new Set(sourceValues));
}
