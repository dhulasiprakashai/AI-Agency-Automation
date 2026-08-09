import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const urlRaw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const url = urlRaw && !urlRaw.startsWith("http") ? `https://${urlRaw}.supabase.co` : urlRaw;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (serviceKey && url) {
    // Return admin client using supabase-js directly to bypass RLS and cookie limitations
    return createSupabaseClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }

  const cookieStore = await cookies();

  if (!url || !anonKey) {
    // Only warn once on server if needed, to avoid cluttering logs
    if (process.env.NODE_ENV !== "production") {
      console.warn("Supabase server client: Credentials not configured. App is running in Demo/Mock mode.");
    }
  }

  return createServerClient(
    url || "https://placeholder-url.supabase.co",
    anonKey || "placeholder-anon-key",
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Handled when calling setAll from Server Components
          }
        },
      },
    }
  );
}
