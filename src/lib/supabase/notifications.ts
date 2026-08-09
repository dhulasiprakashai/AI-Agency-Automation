import { createClient as createBrowserClient } from "./client";
import { Notification, NotificationInput } from "@/types/notification";
import { isSupabaseConfigured } from "./leads";

const NOTIFICATIONS_STORAGE_KEY = "ai-agency-notifications-db";

const DEFAULT_NOTIFICATIONS: Notification[] = [
  {
    id: "notif-1",
    type: "Lead",
    title: "New Hot Lead Captured",
    message: "Bruce Wayne from Wayne Enterprises submitted a quote request for Website Development.",
    entity_type: "lead",
    entity_id: "lead-2",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 mins ago
  },
  {
    id: "notif-2",
    type: "Automation",
    title: "Lead AI Analysis Completed",
    message: "Sarah Connor has been analyzed automatically. Score: HOT.",
    entity_type: "lead",
    entity_id: "lead-1",
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
  }
];

const getLocalNotifications = (): Notification[] => {
  if (typeof window === "undefined") return DEFAULT_NOTIFICATIONS;
  const stored = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
    return DEFAULT_NOTIFICATIONS;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
};

const saveLocalNotifications = (notifs: Notification[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifs));
  }
};

export async function getNotifications(): Promise<Notification[]> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  } else {
    return getLocalNotifications().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
}

export async function createNotification(input: NotificationInput): Promise<Notification> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("notifications")
      .insert([{ ...input, read: false }])
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const notifs = getLocalNotifications();
    const newNotif: Notification = {
      ...input,
      id: input.id || `notif-${Date.now()}`,
      read: false,
      created_at: new Date().toISOString(),
    };
    notifs.push(newNotif);
    saveLocalNotifications(notifs);
    return newNotif;
  }
}

export async function markAsRead(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", id);
    if (error) throw error;
    return true;
  } else {
    const notifs = getLocalNotifications();
    const index = notifs.findIndex(n => n.id === id);
    if (index === -1) return false;
    notifs[index].read = true;
    saveLocalNotifications(notifs);
    return true;
  }
}

export async function markAllAsRead(): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("read", false);
    if (error) throw error;
    return true;
  } else {
    const notifs = getLocalNotifications();
    const updated = notifs.map(n => ({ ...n, read: true }));
    saveLocalNotifications(updated);
    return true;
  }
}
