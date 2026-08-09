"use client";

import React, { useState, useEffect } from "react";
import { getLeads } from "@/lib/supabase/leads";
import { getProposals } from "@/lib/supabase/proposals";
import {
  Users,
  Flame,
  FileText,
  Clock,
  TrendingUp,
  ArrowRight,
  Brain,
  Zap,
  CheckCircle,
  AlertTriangle,
  Play
} from "lucide-react";

export default function DashboardPage() {
  const [user, setUser] = useState<{ full_name: string; role: string } | null>(null);
  const [leadsCount, setLeadsCount] = useState(148);
  const [hotLeadsCount, setHotLeadsCount] = useState(32);
  const [proposalsCount, setProposalsCount] = useState(84);
  const [analyzedCount, setAnalyzedCount] = useState(48);

  useEffect(() => {
    const savedUser = localStorage.getItem("ai-agency-user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    loadRealStats();
  }, []);

  const loadRealStats = async () => {
    try {
      const allLeads = await getLeads();
      const allProposals = await getProposals();
      
      setLeadsCount(allLeads.length);
      const hot = allLeads.filter(l => (l.ai_lead_score || l.lead_score) === "Hot").length;
      setHotLeadsCount(hot);
      setProposalsCount(allProposals.length);
      
      const analyzed = allLeads.filter(l => !!l.ai_analyzed_at).length;
      setAnalyzedCount(analyzed);
    } catch (e) {
      console.error("Dashboard stats query error:", e);
    }
  };

  const stats = [
    { name: "Total Leads", value: String(leadsCount), change: "+12%", changeType: "increase", icon: Users },
    { name: "Hot Leads", value: String(hotLeadsCount), change: "+8%", changeType: "increase", icon: Flame, color: "text-amber-600 bg-amber-50" },
    { name: "Proposals Created", value: String(proposalsCount), change: "+24%", changeType: "increase", icon: FileText },
    { name: "AI Analyzed", value: String(analyzedCount), change: "New", changeType: "increase", icon: Brain, color: "text-violet-600 bg-violet-50" },
    { name: "Conversion Rate", value: "22.4%", change: "+1.8%", changeType: "increase", icon: TrendingUp },
  ];

  const recentLeads = [
    { id: 1, name: "Sarah Connor", company: "Cyberdyne Systems", service: "CRM Automation", budget: "$15,000", score: "Hot", status: "Qualified", date: "2026-07-30" },
    { id: 2, name: "Bruce Wayne", company: "Wayne Enterprises", service: "Website Development", budget: "$45,000", score: "Hot", status: "New", date: "2026-07-30" },
    { id: 3, name: "Peter Parker", company: "Daily Bugle", service: "SEO & Ads", budget: "$2,500", score: "Warm", status: "Contacted", date: "2026-07-29" },
    { id: 4, name: "Tony Stark", company: "Stark Industries", service: "CRM Automation", budget: "$75,000", score: "Hot", status: "Proposal Sent", date: "2026-07-28" },
    { id: 5, name: "Clark Kent", company: "Daily Planet", service: "Branding", budget: "$8,000", score: "Cold", status: "Negotiation", date: "2026-07-27" },
  ];

  const recentActivities = [
    { id: 1, type: "lead", message: "New lead Bruce Wayne (Wayne Enterprises) captured.", time: "10m ago" },
    { id: 2, type: "analysis", message: "AI completed analysis for Sarah Connor - Lead Score: HOT.", time: "45m ago" },
    { id: 3, type: "proposal", message: "AI generated proposal for Tony Stark (CRM Automation).", time: "2h ago" },
    { id: 4, type: "followup", message: "Email follow-up automated task scheduled for Peter Parker.", time: "4h ago" },
  ];

  const automations = [
    { name: "Lead Intake & AI Scoring", trigger: "Form Submit", action: "AI Lead Analysis", status: "Active", runs: 148, success: 148, failed: 0 },
    { name: "Proposal Draft Creator", trigger: "Status -> Qualified", action: "Generate AI Proposal", status: "Active", runs: 84, success: 82, failed: 2 },
    { name: "Auto Follow-up Scheduler", trigger: "Proposal Sent", action: "Schedule Follow-up Task", status: "Active", runs: 79, success: 79, failed: 0 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Welcome banner */}
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-slate-800">
          Welcome back, {user?.full_name || "Agent"}!
        </h2>
        <p className="text-slate-500 text-sm">
          Here is a summary of your agency's automated operations pipeline.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const iconColor = stat.color || "text-primary bg-primary/10";
          return (
            <div key={stat.name} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-lg ${iconColor}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  stat.changeType === "increase" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                }`}>
                  {stat.change}
                </span>
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-medium text-slate-500">{stat.name}</h3>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts / SVGs Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Lead Trend Graph Shell */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-800">Leads & Conversion Trend</h3>
            <span className="text-xs text-slate-400">Past 30 Days (Demo Analytics)</span>
          </div>
          {/* Beautiful SVG mockup chart */}
          <div className="h-60 w-full relative bg-slate-50/50 rounded-lg border border-dashed border-slate-200 flex items-center justify-center overflow-hidden">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              {/* Gradients */}
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0066cc" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#0066cc" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* Horizontal Gridlines */}
              <line x1="0" y1="20" x2="100" y2="20" stroke="#f1f5f9" strokeWidth="0.5" />
              <line x1="0" y1="40" x2="100" y2="40" stroke="#f1f5f9" strokeWidth="0.5" />
              <line x1="0" y1="60" x2="100" y2="60" stroke="#f1f5f9" strokeWidth="0.5" />
              <line x1="0" y1="80" x2="100" y2="80" stroke="#f1f5f9" strokeWidth="0.5" />
              {/* Trend Line Area */}
              <path d="M 0 90 Q 20 70 40 45 T 80 30 T 100 20 L 100 100 L 0 100 Z" fill="url(#chartGradient)" />
              {/* Trend Line */}
              <path d="M 0 90 Q 20 70 40 45 T 80 30 T 100 20" fill="none" stroke="#0066cc" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <div className="absolute flex gap-8 bottom-4 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />Leads Generated</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-slate-300" />Target Baseline</span>
            </div>
            <span className="absolute top-4 left-4 bg-white/90 shadow-sm border border-slate-100 rounded px-2 py-1 text-[10px] font-bold text-slate-700">
              Peak: 24 Leads/Day
            </span>
          </div>
        </div>

        {/* Lead Status Distribution (Pie Chart Mock) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800 mb-4">Pipeline Distribution</h3>
          <div className="h-60 w-full bg-slate-50/50 rounded-lg border border-dashed border-slate-200 flex flex-col items-center justify-center p-4">
            <div className="relative h-28 w-28 flex items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                <path className="text-slate-200" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path className="text-primary" strokeDasharray="40, 100" strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path className="text-amber-500" strokeDasharray="25, 100" strokeDashoffset="-40" strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path className="text-emerald-500" strokeDasharray="20, 100" strokeDashoffset="-65" strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              </svg>
              <div className="absolute text-center">
                <span className="text-xl font-bold text-slate-800">148</span>
                <span className="block text-[9px] text-slate-400 uppercase tracking-wider font-semibold">Leads</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center w-full text-xs font-medium text-slate-600">
              <div>
                <span className="inline-block h-2 w-2 rounded-full bg-primary mr-1" />
                New (40%)
              </div>
              <div>
                <span className="inline-block h-2 w-2 rounded-full bg-amber-500 mr-1" />
                Contacted (25%)
              </div>
              <div>
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 mr-1" />
                Qualified (20%)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Leads Table & Activity Feed Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Leads Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm lg:col-span-2 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-800">Recent Pipeline Additions</h3>
            <button className="text-xs font-semibold text-primary hover:text-primary-foreground flex items-center gap-1">
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-6">Name</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4 text-right">Budget</th>
                  <th className="py-3 px-4 text-center">Score</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {recentLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-slate-900">{lead.name}</td>
                    <td className="py-3.5 px-4 text-slate-500">{lead.company}</td>
                    <td className="py-3.5 px-4">{lead.service}</td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-800">{lead.budget}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                        lead.score === "Hot" 
                          ? "bg-amber-50 text-amber-700" 
                          : lead.score === "Warm" 
                          ? "bg-blue-50 text-blue-700" 
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {lead.score}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                        lead.status === "New" 
                          ? "bg-blue-50 text-blue-700" 
                          : lead.status === "Qualified" 
                          ? "bg-emerald-50 text-emerald-700" 
                          : "bg-amber-50 text-amber-700"
                      }`}>
                        {lead.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Activity & Automation Widget */}
        <div className="space-y-6">
          {/* Recent Activity */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800 mb-4">Operations Log</h3>
            <div className="space-y-4">
              {recentActivities.map((act) => (
                <div key={act.id} className="flex gap-3 text-sm items-start">
                  <div className="h-6 w-6 shrink-0 mt-0.5 flex items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    {act.type === "lead" ? <Users className="h-3.5 w-3.5" /> : act.type === "analysis" ? <Brain className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-600 text-xs leading-normal">{act.message}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">{act.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Automation Status */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-800">Workflow Engines</h3>
              <span className="flex h-2 w-2 relative"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" /></span>
            </div>
            <div className="space-y-3">
              {automations.map((auto) => (
                <div key={auto.name} className="border border-slate-100 rounded-lg p-3 hover:border-slate-200 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 truncate">{auto.name}</span>
                    <span className="text-[9px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">Active</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Runs: {auto.runs}</span>
                    <span className="text-emerald-600">Success: {auto.success}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
