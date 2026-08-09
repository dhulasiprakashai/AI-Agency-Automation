"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getNotifications, markAsRead, markAllAsRead } from "@/lib/supabase/notifications";
import { Notification } from "@/types/notification";
import {
  Search,
  Bell,
  Menu,
  ChevronDown,
  User,
  Settings,
  LogOut,
  Sparkles,
  FileText,
  Clock,
  Zap,
  Check
} from "lucide-react";

interface HeaderProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export default function Header({ mobileOpen, setMobileOpen }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{
    full_name: string;
    email: string;
    role: string;
    avatar_url: string;
  } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("ai-agency-user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    loadNotifications();

    // Poll for new notifications every 10 seconds in the background
    const interval = setInterval(() => {
      loadNotifications();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadNotifications = async () => {
    try {
      const list = await getNotifications();
      setNotifications(list);
    } catch (e) {
      console.error("Failed to load notifications:", e);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    document.cookie = "ai-agency-auth-session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    localStorage.removeItem("ai-agency-user");
    window.location.href = "/login";
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      await loadNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  const handleNotificationClick = async (n: Notification) => {
    try {
      await markAsRead(n.id);
      setNotifOpen(false);
      await loadNotifications();
      
      // Redirect to entity details
      if (n.entity_type === "lead" && n.entity_id) {
        router.push(`/dashboard/leads`);
      } else if (n.entity_type === "proposal" && n.entity_id) {
        router.push(`/dashboard/proposals/${n.entity_id}`);
      } else if (n.entity_type === "followup") {
        router.push(`/dashboard/followups`);
      } else if (n.entity_type === "automation") {
        router.push(`/dashboard/automations/logs`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Generate dynamic page title based on path
  const getPageTitle = () => {
    if (pathname === "/dashboard") return "Operations Dashboard";
    if (pathname.startsWith("/dashboard/leads")) return "Leads Management";
    if (pathname.startsWith("/dashboard/analyzer")) return "AI Lead Analyzer";
    if (pathname.startsWith("/dashboard/proposals")) return "AI Proposals";
    if (pathname.startsWith("/dashboard/followups")) return "Follow-ups";
    if (pathname.startsWith("/dashboard/analytics")) return "System Analytics";
    if (pathname.startsWith("/dashboard/automations")) return "Automation Rules";
    if (pathname.startsWith("/dashboard/settings")) return "Settings";
    return "AI Agency";
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getNotifIcon = (type: Notification["type"]) => {
    switch (type) {
      case "Lead":
        return <Sparkles className="h-4 w-4 text-amber-500" />;
      case "Proposal":
        return <FileText className="h-4 w-4 text-primary" />;
      case "Follow-up":
        return <Clock className="h-4 w-4 text-emerald-500" />;
      case "Automation":
        return <Zap className="h-4 w-4 text-violet-500" />;
      default:
        return <Bell className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/80 backdrop-blur-md px-6">
      {/* Title / Hamburger */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold text-slate-800 hidden sm:block">
          {getPageTitle()}
        </h1>
      </div>

      {/* Action Items */}
      <div className="flex items-center gap-4">
        {/* Placeholder Search */}
        <div className="relative hidden md:block w-64">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search leads, tasks, records..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white transition-all"
          />
        </div>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto rounded-xl border border-slate-100 bg-white p-2 shadow-xl ring-1 ring-slate-950/5 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-[10px] font-medium bg-red-50 text-red-600 rounded-full px-2 py-0.5">
                      {unreadCount} Unread
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs font-semibold text-primary hover:text-primary-foreground flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" /> Mark all read
                  </button>
                )}
              </div>
              <div className="mt-1 divide-y divide-slate-50 max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`p-3 text-sm hover:bg-slate-50 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer ${
                        !notif.read ? "bg-slate-50/70 font-semibold text-slate-900" : "text-slate-600"
                      }`}
                    >
                      <div className="mt-0.5 p-1 rounded bg-slate-100">
                        {getNotifIcon(notif.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold leading-normal truncate">{notif.title}</p>
                        <p className="text-[11px] font-medium text-slate-500 mt-0.5 leading-normal line-clamp-2">
                          {notif.message}
                        </p>
                        <span className="text-[9px] text-slate-400 mt-1 block font-medium">
                          {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {!notif.read && (
                        <span className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0 animate-pulse" />
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Menu Dropdown */}
        {user && (
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-2 rounded-xl p-1 hover:bg-slate-50 transition-colors"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="h-8 w-8 rounded-full border border-slate-200 bg-white"
              />
              <span className="text-sm font-medium text-slate-700 hidden sm:block">
                {user.full_name}
              </span>
              <ChevronDown className="h-4 w-4 text-slate-400 hidden sm:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-100 bg-white p-2 shadow-xl ring-1 ring-slate-950/5 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-3 py-2 border-b border-slate-100 lg:hidden">
                  <p className="text-sm font-semibold text-slate-800">{user.full_name}</p>
                  <p className="text-xs text-slate-400 truncate">{user.email}</p>
                </div>
                <div className="py-1">
                  <button className="flex w-full items-center gap-2 rounded-lg py-2 px-3 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-800">
                    <User className="h-4 w-4 text-slate-400" />
                    <span>My Profile</span>
                  </button>
                  <button className="flex w-full items-center gap-2 rounded-lg py-2 px-3 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-800">
                    <Settings className="h-4 w-4 text-slate-400" />
                    <span>Settings</span>
                  </button>
                </div>
                <div className="border-t border-slate-100 pt-1 mt-1">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg py-2 px-3 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
