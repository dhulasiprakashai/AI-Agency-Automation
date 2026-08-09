export type NotificationType = "Lead" | "Proposal" | "Follow-up" | "Automation" | "System";

export interface Notification {
  id: string;
  user_id?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  entity_type?: string | null;
  entity_id?: string | null;
  read: boolean;
  created_at: string;
}

export type NotificationInput = Omit<Notification, "id" | "created_at" | "read"> & {
  id?: string;
  read?: boolean;
};
