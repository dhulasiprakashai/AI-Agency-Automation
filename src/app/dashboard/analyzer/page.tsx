"use client";

import React, { useState, useEffect } from "react";
import { getLeads, updateLead, isSupabaseConfigured } from "@/lib/supabase/leads";
import { Lead } from "@/types/lead";
import LeadDetails from "@/components/leads/LeadDetails";
import {
  Brain,
  Sparkles,
  Flame,
  AlertCircle,
  CheckCircle,
  Loader2,
  Clock,
  ArrowRight,
  ChevronRight,
  Database,
  Search,
  Activity,
  Plus
} from "lucide-react";

export default function AIAnalyzerPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbMode, setDbMode] = useState<"Supabase" | "Demo">("Demo");
  const [search, setSearch] = useState("");

  // Details drawer state
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Status logs
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDbMode(isSupabaseConfigured() ? "Supabase" : "Demo");
    fetchLeadsData();
  }, []);

  const fetchLeadsData = async () => {
    setLoading(true);
    try {
      const data = await getLeads();
      setLeads(data);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to retrieve leads for analysis.");
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // Perform quick analysis from list view
  const handleQuickAnalyze = async (lead: Lead) => {
    setAnalyzingId(lead.id);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/analyze-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, leadData: lead }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to analyze lead");

      let updatedLead: Lead;
      if (data.demoMode && data.analysis) {
        updatedLead = await updateLead(lead.id, data.analysis);
      } else {
        updatedLead = data.lead;
      }

      setLeads((prev) => prev.map((l) => (l.id === updatedLead.id ? updatedLead : l)));
      showSuccess(`Lead "${lead.full_name}" analyzed successfully.`);
      
      // Sync drawer if open
      if (selectedLead && selectedLead.id === lead.id) {
        setSelectedLead(updatedLead);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to analyze lead.");
    } finally {
      setAnalyzingId(null);
    }
  };

  // Split leads
  const unanalyzedLeads = leads.filter((l) => !l.ai_analyzed_at);
  const analyzedLeads = leads.filter((l) => !!l.ai_analyzed_at);

  // Apply search
  const filterBySearch = (list: Lead[]) => {
    if (!search.trim()) return list;
    const query = search.toLowerCase();
    return list.filter(
      (l) =>
        l.full_name.toLowerCase().includes(query) ||
        (l.company && l.company.toLowerCase().includes(query)) ||
        l.service_required.toLowerCase().includes(query)
    );
  };

  const filteredUnanalyzed = filterBySearch(unanalyzedLeads);
  const filteredAnalyzed = filterBySearch(analyzedLeads);

  // Statistics
  const totalLeads = leads.length;
  const analyzedCount = analyzedLeads.length;
  const pendingCount = unanalyzedLeads.length;
  
  const hotCount = analyzedLeads.filter((l) => l.ai_lead_score === "Hot").length;
  const warmCount = analyzedLeads.filter((l) => l.ai_lead_score === "Warm").length;
  const coldCount = analyzedLeads.filter((l) => l.ai_lead_score === "Cold").length;

  const handleOpenLeadDetails = (lead: Lead) => {
    setSelectedLead(lead);
    setIsDetailsOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-800">AI Analyzer Control Center</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
              <Database className="h-3 w-3" /> {dbMode} Mode
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Analyze client project requirements, evaluate priority parameters, and build targeted sales pitches using AI.
          </p>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-800 animate-in fade-in duration-200">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-100 p-4 text-sm text-rose-800 animate-in fade-in duration-200">
          <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Leads</span>
          <span className="text-2xl font-black text-slate-800 block mt-2">{totalLeads}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Analyzed Leads</span>
          <span className="text-2xl font-black text-violet-700 block mt-2">{analyzedCount}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Hot AI Leads</span>
          <span className="text-2xl font-black text-rose-600 block mt-2">{hotCount}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Warm AI Leads</span>
          <span className="text-2xl font-black text-amber-600 block mt-2">{warmCount}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Needs Analysis</span>
          <span className="text-2xl font-black text-slate-500 block mt-2">{pendingCount}</span>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search leads by name, company, or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-800 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      {/* Main Panels Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Needs AI Analysis */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm lg:col-span-5 flex flex-col h-[550px]">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-slate-400" /> Needs AI Analysis ({unanalyzedLeads.length})
          </h3>
          <div className="flex-1 overflow-y-auto mt-4 space-y-3 pr-1">
            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-primary mb-2" />
                <span className="text-xs">Loading leads...</span>
              </div>
            ) : filteredUnanalyzed.length > 0 ? (
              filteredUnanalyzed.map((lead) => (
                <div
                  key={lead.id}
                  className="group border border-slate-100 hover:border-slate-200 bg-slate-50/50 hover:bg-slate-50 rounded-xl p-3.5 flex items-center justify-between transition-all"
                >
                  <div
                    className="min-w-0 flex-1 cursor-pointer"
                    onClick={() => handleOpenLeadDetails(lead)}
                  >
                    <h4 className="font-bold text-slate-900 text-sm truncate">{lead.full_name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{lead.company || "No Company Specified"}</p>
                    <span className="inline-block mt-2 rounded bg-blue-50 border border-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                      {lead.service_required}
                    </span>
                  </div>
                  <button
                    disabled={analyzingId !== null}
                    onClick={() => handleQuickAnalyze(lead)}
                    className="ml-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 hover:bg-violet-700 text-white shadow-sm transition-all cursor-pointer"
                    title="Analyze with AI"
                  >
                    {analyzingId === lead.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Brain className="h-4 w-4" />
                    )}
                  </button>
                </div>
              ))
            ) : (
              <div className="py-20 text-center text-slate-400">
                <p className="text-xs italic">No leads require analysis matching criteria.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Analyzed Insights */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm lg:col-span-7 flex flex-col h-[550px]">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
            <Brain className="h-4 w-4 text-violet-600" /> Recent AI Analyses ({analyzedLeads.length})
          </h3>
          <div className="flex-1 overflow-y-auto mt-4 space-y-3 pr-1">
            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-primary mb-2" />
                <span className="text-xs">Loading logs...</span>
              </div>
            ) : filteredAnalyzed.length > 0 ? (
              filteredAnalyzed.map((lead) => (
                <div
                  key={lead.id}
                  onClick={() => handleOpenLeadDetails(lead)}
                  className="border border-slate-100 hover:border-slate-200 bg-white hover:bg-slate-50/50 rounded-xl p-4 flex items-start justify-between cursor-pointer transition-all shadow-sm group"
                >
                  <div className="min-w-0 flex-1 pr-4">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-sm truncate">{lead.full_name}</h4>
                      {lead.ai_priority === "High" && (
                        <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[9px] font-bold text-red-800">
                          High
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {lead.company ? `${lead.company} • ` : ""}{lead.service_required}
                    </p>
                    <p className="text-xs text-slate-600 mt-2 bg-slate-50 border border-slate-100 rounded-lg p-2 italic leading-relaxed line-clamp-2">
                      {lead.ai_summary}
                    </p>
                  </div>
                  <div className="flex flex-col items-end shrink-0 justify-between h-full space-y-4">
                    {lead.ai_lead_score === "Hot" ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-150">
                        <Flame className="h-3 w-3 fill-rose-500 text-rose-500" /> Hot
                      </span>
                    ) : lead.ai_lead_score === "Warm" ? (
                      <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-150">
                        Warm
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-150">
                        Cold
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-slate-350 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              ))
            ) : (
              <div className="py-20 text-center text-slate-400">
                <p className="text-xs italic">No analyzed leads records found.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Details Slide-out Drawer */}
      <LeadDetails
        isOpen={isDetailsOpen}
        lead={selectedLead}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedLead(null);
        }}
        onEdit={() => {}} // No editing from analyzer view
        onUpdate={(updatedLead) => {
          setSelectedLead(updatedLead);
          setLeads((prev) => prev.map((l) => (l.id === updatedLead.id ? updatedLead : l)));
        }}
      />
    </div>
  );
}
