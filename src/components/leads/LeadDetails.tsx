"use client";

import React, { useState } from "react";
import { Lead } from "@/types/lead";
import { updateLead } from "@/lib/supabase/leads";
import { createProposal } from "@/lib/supabase/proposals";
import { useRouter } from "next/navigation";
import {
  X,
  Mail,
  Phone,
  Calendar,
  DollarSign,
  Tag,
  Briefcase,
  Brain,
  Sparkles,
  Flame,
  HelpCircle,
  Loader2,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  FilePlus,
  AlertCircle
} from "lucide-react";

interface LeadDetailsProps {
  isOpen: boolean;
  lead: Lead | null;
  onClose: () => void;
  onEdit: (lead: Lead) => void;
  onUpdate?: (updatedLead: Lead) => void;
}

export default function LeadDetails({
  isOpen,
  lead,
  onClose,
  onEdit,
  onUpdate
}: LeadDetailsProps) {
  const router = useRouter();

  // Local state for actions
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingProposal, setGeneratingProposal] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !lead) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const handleAnalyzeWithAI = async () => {
    setAnalyzing(true);
    setError(null);
    setSuccess(null);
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
        // Demo mode: update local storage directly
        updatedLead = await updateLead(lead.id, data.analysis);
      } else {
        // Supabase updated data
        updatedLead = data.lead;
      }

      setSuccess(data.demoMode ? "Demo AI Mode analysis generated." : "AI lead analysis completed.");
      if (onUpdate) onUpdate(updatedLead);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to run AI analysis.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateAIProposal = async () => {
    setGeneratingProposal(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/ai/generate-proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, leadData: lead }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate proposal draft");

      // Save proposal in service layer
      const newProposal = await createProposal({
        lead_id: lead.id,
        title: `Proposal: ${lead.service_required} for ${lead.company || lead.full_name}`,
        content: data.content,
        status: "Draft",
        ai_generated: true,
        ai_model: data.model || "gpt-4o-mini",
        generated_at: new Date().toISOString(),
      });

      setSuccess("Proposal draft generated successfully!");
      onClose();
      router.push(`/dashboard/proposals/${newProposal.id}`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate proposal.");
    } finally {
      setGeneratingProposal(false);
    }
  };

  const getScoreBadge = (score: Lead["lead_score"]) => {
    switch (score) {
      case "Hot":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 border border-rose-200">
            <Flame className="h-3.5 w-3.5 fill-rose-500 text-rose-500" /> Hot
          </span>
        );
      case "Warm":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
            Warm
          </span>
        );
      case "Cold":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 border border-slate-200">
            Cold
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 border border-dashed border-slate-300 px-3 py-1 text-xs font-medium text-slate-400">
            <HelpCircle className="h-3.5 w-3.5 text-slate-300" /> Pending Score
          </span>
        );
    }
  };

  const getPriorityBadge = (priority: Lead["ai_priority"]) => {
    switch (priority) {
      case "High":
        return (
          <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
            High Priority
          </span>
        );
      case "Medium":
        return (
          <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            Medium Priority
          </span>
        );
      case "Low":
        return (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            Low Priority
          </span>
        );
      default:
        return null;
    }
  };

  const getIntentBadge = (intent: Lead["ai_customer_intent"]) => {
    switch (intent) {
      case "High":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
            <TrendingUp className="h-3.5 w-3.5" /> High Intent
          </span>
        );
      case "Medium":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
            Medium Intent
          </span>
        );
      case "Low":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            Low Intent
          </span>
        );
      default:
        return null;
    }
  };

  // Determine if lead was analyzed
  const isAnalyzed = !!lead.ai_analyzed_at;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Click outside to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Slide-out Panel */}
      <div className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 animate-in slide-in-from-right duration-250 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Lead Dossier</h3>
            <p className="text-xs text-slate-400 mt-1">Detailed system overview for {lead.full_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(lead)}
              className="rounded-xl border border-slate-200 py-1.5 px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Edit Details
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Notifications Inside Dossier */}
          {success && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-xs text-emerald-800">
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{success}</span>
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-100 p-4 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Top Info Hero Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
              {lead.full_name.split(" ").map(n => n[0]).join("")}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-slate-900 text-lg leading-tight truncate">{lead.full_name}</h4>
              <p className="text-sm text-slate-500 mt-1 leading-tight">{lead.company || "No Company Specified"}</p>
              <div className="mt-3 flex flex-wrap gap-2 items-center">
                {getScoreBadge(lead.ai_lead_score || lead.lead_score)}
                {getPriorityBadge(lead.ai_priority)}
                <span className="inline-flex rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-[10px] font-semibold text-slate-700">
                  Status: {lead.status}
                </span>
              </div>
            </div>
          </div>

          {/* AI Insights Card */}
          <div className="bg-gradient-to-br from-violet-500/5 to-indigo-500/5 border border-violet-500/10 rounded-2xl p-5 relative overflow-hidden space-y-4">
            <div className="absolute top-0 right-0 h-16 w-16 bg-violet-500/5 rounded-full blur-xl pointer-events-none" />
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-violet-700">
                <Brain className="h-5 w-5 shrink-0" />
                <h4 className="font-bold text-sm uppercase tracking-wider">AI Operations Analyst</h4>
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-violet-500" />
              </div>
              {isAnalyzed && (
                <span className="text-[10px] font-semibold text-slate-400 bg-slate-100/50 rounded px-1.5 py-0.5">
                  Analyzed
                </span>
              )}
            </div>

            {analyzing ? (
              /* Analyzing Loader */
              <div className="py-8 flex flex-col items-center justify-center text-slate-500 space-y-3">
                <Loader2 className="h-7 w-7 animate-spin text-violet-600" />
                <p className="text-sm font-semibold text-violet-700">Analyzing lead requirements...</p>
              </div>
            ) : !isAnalyzed ? (
              /* Not Analyzed State */
              <div className="py-4 text-center space-y-4">
                <p className="text-slate-500 text-xs italic">
                  AI analysis has not been run yet. Submit this lead to evaluate client intent, service recommendation, and construct proposal drafts.
                </p>
                <button
                  onClick={handleAnalyzeWithAI}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white py-2 px-4 text-xs font-semibold transition-all cursor-pointer w-full"
                >
                  <Brain className="h-4 w-4" /> Analyze with AI
                </button>
              </div>
            ) : (
              /* Analyzed State */
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Intent and Estimated Value metrics */}
                <div className="grid grid-cols-2 gap-3 bg-white/40 backdrop-blur-sm border border-slate-100 rounded-xl p-3">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Customer Intent</span>
                    <div className="mt-1">{getIntentBadge(lead.ai_customer_intent) || "—"}</div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Est. Deal Value</span>
                    <div className="text-sm font-bold text-slate-800 mt-1">
                      {lead.ai_estimated_value || "—"}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Requirement Summary</span>
                  <p className="text-xs text-slate-700 mt-1 bg-white/60 backdrop-blur-sm border border-slate-100 rounded-lg p-3 italic leading-relaxed">
                    {lead.ai_summary}
                  </p>
                </div>

                {lead.ai_recommended_service && (
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Recommended Service</span>
                    <p className="text-xs font-semibold text-slate-800 mt-1 bg-white/60 backdrop-blur-sm border border-slate-100 rounded-lg p-2.5">
                      {lead.ai_recommended_service}
                    </p>
                  </div>
                )}

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Recommended Action</span>
                  <p className="text-xs text-indigo-950 mt-1 font-semibold bg-indigo-50 border border-indigo-100/50 rounded-lg p-3">
                    {lead.ai_recommended_action}
                  </p>
                </div>

                {lead.ai_risk_notes && (
                  <div className="bg-rose-50/50 border border-rose-100 rounded-lg p-3 flex gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">Risk Factors</span>
                      <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">{lead.ai_risk_notes}</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    disabled={generatingProposal}
                    onClick={handleGenerateAIProposal}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white py-2 px-3 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-sm shadow-violet-600/10"
                  >
                    {generatingProposal ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <FilePlus className="h-4 w-4" /> Generate AI Proposal
                      </>
                    )}
                  </button>
                  <button
                    disabled={analyzing}
                    onClick={handleAnalyzeWithAI}
                    className="rounded-xl border border-slate-200 py-2 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                    title="Run analysis again"
                  >
                    Re-analyze
                  </button>
                </div>

                {/* Timestamp */}
                {lead.ai_analyzed_at && (
                  <div className="text-[9px] text-slate-400 italic text-right pt-1">
                    AI Analyzed: {formatDate(lead.ai_analyzed_at)}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Core Info Grid */}
          <div className="space-y-4">
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-2">
              Lead Specifications
            </h4>
            <div className="grid grid-cols-2 gap-4">
              {/* Budget */}
              <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-sm flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                  <DollarSign className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Budget</span>
                  <span className="text-sm font-bold text-slate-800">
                    {lead.budget
                      ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(lead.budget)
                      : "—"}
                  </span>
                </div>
              </div>

              {/* Service Required */}
              <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-sm flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 block font-semibold">Service</span>
                  <span className="text-sm font-bold text-slate-800 block truncate">{lead.service_required}</span>
                </div>
              </div>

              {/* Source */}
              <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-sm flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-50 text-slate-500">
                  <Tag className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Source</span>
                  <span className="text-sm font-semibold text-slate-700">{lead.source || "—"}</span>
                </div>
              </div>

              {/* Timeline Dates */}
              <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-sm flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-50 text-slate-500">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Created</span>
                  <span className="text-xs font-semibold text-slate-500">
                    {new Date(lead.created_at).toLocaleDateString("en-US")}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-2">
              Contact Information
            </h4>
            <div className="space-y-2">
              <a
                href={`mailto:${lead.email}`}
                className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors text-slate-600 hover:text-primary text-sm font-medium"
              >
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-mono text-xs truncate">{lead.email}</span>
              </a>
              {lead.phone && (
                <a
                  href={`tel:${lead.phone}`}
                  className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors text-slate-600 hover:text-primary text-sm font-medium"
                >
                  <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>{lead.phone}</span>
                </a>
              )}
            </div>
          </div>

          {/* Detailed Requirements */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-2">
              Requirements Log
            </h4>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">
              {lead.requirements || "No specific requirement logs provided. Use Edit Details to add."}
            </div>
          </div>

          {/* Audit Timeline */}
          <div className="text-[10px] text-slate-400 font-medium flex items-center justify-between border-t border-slate-100 pt-6 shrink-0">
            <span>Dossier Created: {formatDate(lead.created_at)}</span>
            <span>Last Updated: {formatDate(lead.updated_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
