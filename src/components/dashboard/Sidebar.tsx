"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Brain,
  FileText,
  Clock,
  BarChart3,
  GitFork,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert
} from "lucide-react";

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export default function Sidebar({ mobileOpen, setMobileOpen }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [user, setUser] = useState<{
    full_name: string;
    email: string;
    role: string;
    avatar_url: string;
  } | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("ai-agency-user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    } else {
      setUser({
        full_name: "Demo Admin",
        email: "admin@agency.com",
        role: "Admin",
        avatar_url: "https://api.dicebear.com/7.x/initials/svg?seed=Demo&backgroundColor=0066cc",
      });
    }
  }, []);

  const handleLogout = () => {
    // Clear mock session cookie
    document.cookie = "ai-agency-auth-session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    localStorage.removeItem("ai-agency-user");
    // Redirect to login
    window.location.href = "/login";
  };

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Leads", href: "/dashboard/leads", icon: Users },
    { name: "AI Analyzer", href: "/dashboard/analyzer", icon: Brain },
    { name: "Proposals", href: "/dashboard/proposals", icon: FileText },
    { name: "Follow-ups", href: "/dashboard/followups", icon: Clock },
    { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
    { name: "Automations", href: "/dashboard/automations", icon: GitFork },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white transition-all duration-300 lg:static lg:z-auto
          ${isCollapsed ? "lg:w-20" : "lg:w-64"}
          ${mobileOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Sidebar Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white shadow-md shadow-primary/20">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            {(!isCollapsed || mobileOpen) && (
              <span className="font-bold text-slate-800 text-base truncate select-none">
                AI Agency
              </span>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:shadow-sm"
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1 py-4 px-3 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                onClick={() => {
                  router.push(item.href);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg py-2.5 px-3 text-sm font-medium transition-all duration-150 cursor-pointer
                  ${isActive 
                    ? "bg-slate-100 text-primary border-l-4 border-primary pl-2 shadow-sm" 
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }
                `}
              >
                <Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-primary" : "text-slate-400"}`} />
                {(!isCollapsed || mobileOpen) && (
                  <span className="truncate">{item.name}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        {user && (
          <div className="border-t border-slate-100 p-4 bg-slate-50/50">
            <div className="flex items-center gap-3 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="h-10 w-10 shrink-0 rounded-full border border-slate-200 bg-white"
              />
              {(!isCollapsed || mobileOpen) && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-700 truncate leading-tight">
                    {user.full_name}
                  </p>
                  <p className="text-xs text-slate-400 truncate mt-0.5 leading-none">
                    {user.email}
                  </p>
                  <span className="inline-flex mt-1 items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                    {user.role}
                  </span>
                </div>
              )}
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className={`mt-4 flex w-full items-center gap-3 rounded-lg py-2 px-3 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer
                ${isCollapsed && !mobileOpen ? "justify-center" : ""}
              `}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              {(!isCollapsed || mobileOpen) && <span>Sign Out</span>}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
