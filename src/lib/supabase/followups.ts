import { createClient as createBrowserClient } from "./client";
import { Followup, FollowupInput } from "@/types/followup";
import { getLeads, isSupabaseConfigured } from "./leads";

const FOLLOWUPS_STORAGE_KEY = "ai-agency-followups-db";

const DEFAULT_FOLLOWUPS: Followup[] = [
  {
    id: "followup-1",
    lead_id: "lead-1", // Sarah Connor
    type: "Call",
    due_date: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(), // Tomorrow
    status: "Pending",
    priority: "High",
    notes: "AI scored lead as Hot. Confirm terminal logging coordinates and automations specifications.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "followup-2",
    lead_id: "lead-5", // Clark Kent
    type: "Email",
    due_date: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 days ago
    status: "Pending", // Will resolve as Overdue visually
    priority: "Low",
    notes: "Offer a revised pricing proposal for the logo refresh. Slow decision loop due to boards.",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "followup-3",
    lead_id: "lead-3", // Peter Parker
    type: "Meeting",
    due_date: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(), // 6 hours ago
    status: "Completed",
    priority: "Medium",
    notes: "SEO audit review complete. Starter budget is aligned.",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    updated_at: new Date().toISOString(),
  }
];

const getLocalFollowups = (): Followup[] => {
  if (typeof window === "undefined") return DEFAULT_FOLLOWUPS;
  const stored = localStorage.getItem(FOLLOWUPS_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(FOLLOWUPS_STORAGE_KEY, JSON.stringify(DEFAULT_FOLLOWUPS));
    return DEFAULT_FOLLOWUPS;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return DEFAULT_FOLLOWUPS;
  }
};

const saveLocalFollowups = (followups: Followup[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(FOLLOWUPS_STORAGE_KEY, JSON.stringify(followups));
  }
};

export async function getFollowups(): Promise<Followup[]> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("followups")
      .select(`
        *,
        leads:lead_id (
          full_name,
          company
        )
      `)
      .order("due_date", { ascending: true });
    if (error) throw error;
    
    return (data || []).map((f: any) => ({
      ...f,
      client_name: f.leads?.full_name,
      company_name: f.leads?.company,
    }));
  } else {
    const followups = getLocalFollowups();
    const leads = await getLeads();

    // Map overdue status on demand if date passed and status is Pending
    return followups.map((f) => {
      const lead = leads.find((l) => l.id === f.lead_id);
      const isPast = new Date(f.due_date).getTime() < Date.now();
      const calculatedStatus = f.status === "Pending" && isPast ? "Overdue" as const : f.status;
      
      return {
        ...f,
        status: calculatedStatus,
        client_name: lead?.full_name,
        company_name: lead?.company,
      };
    }).sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
  }
}

export async function createFollowup(input: FollowupInput): Promise<Followup> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("followups")
      .insert([input])
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const followups = getLocalFollowups();
    const newFollowup: Followup = {
      ...input,
      id: input.id || `followup-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    followups.push(newFollowup);
    saveLocalFollowups(followups);
    return newFollowup;
  }
}

export async function updateFollowup(id: string, updates: Partial<FollowupInput>): Promise<Followup> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("followups")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const followups = getLocalFollowups();
    const index = followups.findIndex((f) => f.id === id);
    if (index === -1) throw new Error("Follow-up not found");

    const updatedFollowup: Followup = {
      ...followups[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    followups[index] = updatedFollowup;
    saveLocalFollowups(followups);
    return updatedFollowup;
  }
}

export async function deleteFollowup(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { error } = await supabase
      .from("followups")
      .delete()
      .eq("id", id);
    if (error) throw error;
    return true;
  } else {
    const followups = getLocalFollowups();
    const filtered = followups.filter((f) => f.id !== id);
    if (filtered.length === followups.length) return false;
    saveLocalFollowups(filtered);
    return true;
  }
}
