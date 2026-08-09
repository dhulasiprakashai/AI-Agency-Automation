"use client";

import React, { useState, useEffect } from "react";
import { Shield, Mail, Lock, Loader2, Info, LayoutDashboard } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/leads";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("admin@agency.com");
  const [password, setPassword] = useState("password123");
  const [role, setRole] = useState("Admin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(true);

  useEffect(() => {
    setIsDemoMode(!isSupabaseConfigured());
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password) {
      setError("Please fill in all fields.");
      setLoading(false);
      return;
    }

    try {
      if (isDemoMode) {
        // Set mock cookie session for middleware detection
        document.cookie = `ai-agency-auth-session=true; path=/; max-age=86400; SameSite=Lax`;
        
        // Save user profile details locally
        const userName = email.split("@")[0];
        const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);
        localStorage.setItem(
          "ai-agency-user",
          JSON.stringify({
            email,
            role,
            full_name: formattedName,
            avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${formattedName}&backgroundColor=0066cc`,
          })
        );
        
        // Add fake delay for realism
        await new Promise((resolve) => setTimeout(resolve, 1000));
        
        // Redirect with reload to ensure middleware catches the cookie
        window.location.href = "/dashboard";
      } else {
        const supabase = createClient();
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (authError) throw authError;
        if (!data.user) throw new Error("Authentication failed");

        // Fetch profile role mapping for matching localStorage configurations
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();

        localStorage.setItem(
          "ai-agency-user",
          JSON.stringify({
            email,
            role: profile?.role || "Staff",
            full_name: profile?.full_name || email.split("@")[0],
            avatar_url: profile?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${email}&backgroundColor=0066cc`,
          })
        );

        window.location.href = "/dashboard";
      }
    } catch (err: any) {
      setError(err.message || "Failed to log in. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-radial from-slate-900 via-slate-950 to-black px-4 py-12 sm:px-6 lg:px-8">
      {/* Background grid effect */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30" />

      <div className="relative w-full max-w-md space-y-8">
        <div className="flex flex-col items-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/30 ring-1 ring-white/10">
            <LayoutDashboard className="h-6 w-6 text-white" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-white">
            AI Agency Automation
          </h2>
          <p className="mt-2 text-center text-sm text-slate-400">
            Sign in to access your operations dashboard
          </p>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
          {error && (
            <div className="mb-6 rounded-lg bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive-foreground">
              {error}
            </div>
          )}

          <div className="mb-6 flex items-start gap-3 rounded-lg bg-blue-500/10 border border-blue-500/20 p-4 text-sm text-blue-400">
            <Info className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-300">
                {isDemoMode ? "Demo Mode Active" : "Supabase Mode Active"}
              </p>
              <p className="mt-1 text-xs text-blue-300/80">
                {isDemoMode 
                  ? "Use any email and password. Select a role below to customize your experience."
                  : "Please use your registered Supabase credentials."}
              </p>
            </div>
          </div>

          <form className="space-y-6" onSubmit={handleLogin}>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-slate-300">
                Email address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-3 pl-10 pr-3 text-white placeholder-slate-500 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-slate-300">
                Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-3 pl-10 pr-3 text-white placeholder-slate-500 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {isDemoMode && (
              <div className="space-y-2">
                <label htmlFor="role" className="text-sm font-medium text-slate-300">
                  Select User Role (Demo Mode)
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                    <Shield className="h-5 w-5" />
                  </div>
                  <select
                    id="role"
                    name="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-3 pl-10 pr-3 text-white shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm appearance-none"
                  >
                    <option value="Admin" className="bg-slate-900">Admin</option>
                    <option value="Manager" className="bg-slate-900">Manager</option>
                    <option value="Staff" className="bg-slate-900">Staff</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="group relative flex w-full justify-center rounded-xl bg-primary py-3 px-4 text-sm font-semibold text-white hover:bg-primary/95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-slate-950 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  "Sign In"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
