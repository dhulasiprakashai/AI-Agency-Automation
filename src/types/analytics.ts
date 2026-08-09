export interface LeadTrendPoint {
  date: string;
  count: number;
}

export interface DistributionPoint {
  name: string;
  value: number;
}

export interface ProposalPipelineSummary {
  draft: number;
  ready: number;
  sent: number;
  accepted: number;
  rejected: number;
  totalPipelineValue: number | null;
  currency: string | null;
}

export interface AnalyticsOverview {
  totalLeads: number;
  hotLeads: number;
  warmLeads: number;
  newLeads: number;
  leadTrend: LeadTrendPoint[];
  statusDistribution: DistributionPoint[];
  sourceDistribution: DistributionPoint[];
  totalProposals: number;
  proposalStatusDistribution: DistributionPoint[];
  proposalTrend: LeadTrendPoint[];
  proposalPipelineSummary: ProposalPipelineSummary;
}
