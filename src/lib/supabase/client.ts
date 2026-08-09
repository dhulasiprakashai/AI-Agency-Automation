import { createBrowserClient } from "@supabase/ssr";

export const createClient = () => {
  const urlRaw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const url = urlRaw && !urlRaw.startsWith("http") ? `https://${urlRaw}.supabase.co` : urlRaw;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    if (typeof window !== "undefined") {
      console.warn("Supabase browser client: Credentials not configured. App is running in Demo/Mock mode.");
    }
  }

  return createBrowserClient(
    url || "https://placeholder-url.supabase.co",
    anonKey || "placeholder-anon-key"
  );
};
