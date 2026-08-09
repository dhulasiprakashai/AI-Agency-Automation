export type FollowupType = "Email" | "Call" | "WhatsApp" | "Meeting" | "Proposal Follow-up" | "General Reminder";
export type FollowupStatus = "Pending" | "Completed" | "Skipped" | "Overdue";
export type FollowupPriority = "High" | "Medium" | "Low";

export interface Followup {
  id: string;
  lead_id: string;
  type: FollowupType;
  due_date: string;
  status: FollowupStatus;
  priority: FollowupPriority;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  
  // Joined fields for display
  client_name?: string;
  company_name?: string;
}

export type FollowupInput = Omit<Followup, "id" | "created_at" | "updated_at" | "client_name" | "company_name"> & {
  id?: string;
  created_at?: string;
  updated_at?: string;
};
