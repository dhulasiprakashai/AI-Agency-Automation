export type ProposalStatus = "Draft" | "Ready" | "Sent" | "Accepted" | "Rejected";

export interface Proposal {
  id: string;
  lead_id: string;
  title: string;
  content: string;
  status: ProposalStatus;
  created_at: string;
  updated_at: string;
  ai_generated: boolean;
  ai_model?: string | null;
  generated_at?: string | null;

  // Joined lead fields (for presentation)
  client_name?: string;
  company_name?: string;
  service_required?: string;
}

export type ProposalInput = Omit<Proposal, "id" | "created_at" | "updated_at" | "client_name" | "company_name" | "service_required"> & {
  id?: string;
  created_at?: string;
  updated_at?: string;
};
