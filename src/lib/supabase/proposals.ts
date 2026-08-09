import { createClient as createBrowserClient } from "./client";
import { Proposal, ProposalInput } from "@/types/proposal";
import { getLeads, isSupabaseConfigured } from "./leads";

const PROPOSALS_STORAGE_KEY = "ai-agency-proposals-db";

const DEFAULT_PROPOSALS: Proposal[] = [];

const getLocalProposals = (): Proposal[] => {
  if (typeof window === "undefined") return DEFAULT_PROPOSALS;
  const stored = localStorage.getItem(PROPOSALS_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(PROPOSALS_STORAGE_KEY, JSON.stringify(DEFAULT_PROPOSALS));
    return DEFAULT_PROPOSALS;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return DEFAULT_PROPOSALS;
  }
};

const saveLocalProposals = (proposals: Proposal[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(PROPOSALS_STORAGE_KEY, JSON.stringify(proposals));
  }
};

// CRUD implementation for Proposals
export async function getProposals(): Promise<Proposal[]> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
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
    
    return (data || []).map((p: any) => ({
      ...p,
      client_name: p.leads?.full_name,
      company_name: p.leads?.company,
      service_required: p.leads?.service_required,
    }));
  } else {
    const proposals = getLocalProposals();
    const leads = await getLeads();
    
    // Join lead info
    return proposals.map((p) => {
      const lead = leads.find((l) => l.id === p.lead_id);
      return {
        ...p,
        client_name: lead?.full_name,
        company_name: lead?.company,
        service_required: lead?.service_required,
      };
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
}

export async function getProposalById(id: string): Promise<Proposal | null> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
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
    if (!data) return null;

    return {
      ...data,
      client_name: data.leads?.full_name,
      company_name: data.leads?.company,
      service_required: data.leads?.service_required,
    };
  } else {
    const proposals = getLocalProposals();
    const proposal = proposals.find((p) => p.id === id) || null;
    if (!proposal) return null;

    const leads = await getLeads();
    const lead = leads.find((l) => l.id === proposal.lead_id);
    return {
      ...proposal,
      client_name: lead?.full_name,
      company_name: lead?.company,
      service_required: lead?.service_required,
    };
  }
}

export async function createProposal(input: ProposalInput): Promise<Proposal> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("proposals")
      .insert([input])
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const proposals = getLocalProposals();
    const newProposal: Proposal = {
      ...input,
      id: input.id || `proposal-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    proposals.push(newProposal);
    saveLocalProposals(proposals);
    return newProposal;
  }
}

export async function updateProposal(id: string, updates: Partial<ProposalInput>): Promise<Proposal> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("proposals")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const proposals = getLocalProposals();
    const index = proposals.findIndex((p) => p.id === id);
    if (index === -1) throw new Error("Proposal not found");
    
    const updatedProposal: Proposal = {
      ...proposals[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    proposals[index] = updatedProposal;
    saveLocalProposals(proposals);
    return updatedProposal;
  }
}

export async function deleteProposal(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { error } = await supabase
      .from("proposals")
      .delete()
      .eq("id", id);
    if (error) throw error;
    return true;
  } else {
    const proposals = getLocalProposals();
    const filtered = proposals.filter((p) => p.id !== id);
    if (filtered.length === proposals.length) return false;
    saveLocalProposals(filtered);
    return true;
  }
}
