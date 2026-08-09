"use client";

import React, { useState, useEffect } from "react";
import { getProposalById, updateProposal, deleteProposal } from "@/lib/supabase/proposals";
import { getLeadById } from "@/lib/supabase/leads";
import { Proposal, ProposalStatus } from "@/types/proposal";
import { Lead } from "@/types/lead";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Save,
  Copy,
  Printer,
  RefreshCw,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle,
  Eye,
  Edit3,
  Calendar,
  Building2,
  User,
  Briefcase,
  DollarSign
} from "lucide-react";

interface ProposalDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default function ProposalDetailsPage({ params }: ProposalDetailsPageProps) {
  const router = useRouter();
  const [proposalId, setProposalId] = useState<string | null>(null);

  // Data states
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);

  // Editor states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<ProposalStatus>("Draft");
  const [previewMode, setPreviewMode] = useState(false);

  // Notification states
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Action loaders
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    params.then((p) => {
      setProposalId(p.id);
    });
  }, [params]);

  useEffect(() => {
    if (proposalId) {
      loadProposalData();
    }
  }, [proposalId]);

  const loadProposalData = async () => {
    if (!proposalId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await getProposalById(proposalId);
      if (!data) {
        setErrorMsg("Proposal record could not be found.");
        return;
      }
      setProposal(data);
      setTitle(data.title);
      setContent(data.content);
      setStatus(data.status);

      // Load lead requirements as well
      const leadData = await getLeadById(data.lead_id);
      if (leadData) setLead(leadData);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to retrieve proposal document from repository.");
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleSave = async () => {
    if (!proposalId || !proposal) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const updated = await updateProposal(proposalId, {
        title,
        content,
        status,
      });
      setProposal({
        ...proposal,
        title: updated.title,
        content: updated.content,
        status: updated.status,
      });
      showSuccess("Proposal documents saved successfully.");
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to save changes to proposal repository.");
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (!proposal || !lead) return;
    const confirmRegen = window.confirm("Are you sure you want to regenerate this proposal? Any unsaved edits will be lost.");
    if (!confirmRegen) return;

    setRegenerating(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/generate-proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, leadData: lead }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate proposal");

      setContent(data.content);
      showSuccess("Proposal draft regenerated successfully. Review and click Save.");
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to regenerate proposal.");
    } finally {
      setRegenerating(false);
    }
  };

  const handleDelete = async () => {
    if (!proposalId || !proposal) return;
    const confirmDelete = window.confirm(`Permanently delete proposal "${proposal.title}"?`);
    if (!confirmDelete) return;

    setDeleting(true);
    try {
      await deleteProposal(proposalId);
      router.push("/dashboard/proposals");
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to delete proposal.");
      setDeleting(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(content);
      showSuccess("Proposal content copied to clipboard!");
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const renderMarkdownPreview = (text: string) => {
    // Simple mock markdown formatting for basic visual parsing
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      if (line.startsWith("# ")) {
        return <h1 key={idx} className="text-2xl font-black text-slate-900 border-b border-slate-200 pb-2 mt-6 mb-4">{line.replace("# ", "")}</h1>;
      }
      if (line.startsWith("## ")) {
        return <h2 key={idx} className="text-xl font-bold text-slate-800 mt-6 mb-3">{line.replace("## ", "")}</h2>;
      }
      if (line.startsWith("### ")) {
        return <h3 key={idx} className="text-lg font-bold text-slate-800 mt-4 mb-2">{line.replace("### ", "")}</h3>;
      }
      if (line.startsWith("* ") || line.startsWith("- ")) {
        return <li key={idx} className="ml-5 list-disc text-sm text-slate-700 my-1.5 leading-relaxed">{line.substring(2)}</li>;
      }
      if (line.trim() === "---") {
        return <hr key={idx} className="my-6 border-slate-250" />;
      }
      if (line.startsWith("> ")) {
        return (
          <blockquote key={idx} className="border-l-4 border-slate-300 pl-4 py-1 italic my-4 text-slate-650 bg-slate-50 rounded-r-lg">
            {line.replace("> ", "")}
          </blockquote>
        );
      }
      if (line.trim() === "") {
        return <div key={idx} className="h-3" />;
      }
      return <p key={idx} className="text-sm text-slate-700 leading-relaxed my-2">{line}</p>;
    });
  };

  if (loading) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
        <p className="font-semibold text-sm">Retrieving proposal documents...</p>
      </div>
    );
  }

  if (errorMsg && !proposal) {
    return (
      <div className="bg-rose-50 border border-rose-100 rounded-2xl p-6 text-center max-w-md mx-auto space-y-4 mt-8">
        <AlertCircle className="h-8 w-8 text-rose-600 mx-auto" />
        <h4 className="font-bold text-rose-800">Proposal Retrieval Error</h4>
        <p className="text-rose-700 text-sm">{errorMsg}</p>
        <Link href="/dashboard/proposals" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 font-semibold mt-4">
          <ArrowLeft className="h-4 w-4" /> Back to Proposals
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300 print:bg-white print:p-0 print:m-0 print:border-none print:shadow-none">
      {/* Top Back Nav & Title Bar - Hidden in print */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/proposals"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Review Proposal Draft</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-slate-400">Proposal ID: {proposal?.id}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={saving}
            onClick={handleSave}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/95 text-white py-2 px-4 text-xs font-semibold shadow-sm transition-all cursor-pointer"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save Changes
          </button>
          <button
            onClick={handleCopyText}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 py-2 px-4 text-xs font-semibold transition-all cursor-pointer"
            title="Copy Raw Markdown"
          >
            <Copy className="h-3.5 w-3.5" /> Copy Draft
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 py-2 px-4 text-xs font-semibold transition-all cursor-pointer"
            title="Print Proposal Document"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
          <button
            disabled={deleting}
            onClick={handleDelete}
            className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 py-2 px-4 text-xs font-semibold transition-all cursor-pointer"
            title="Delete Document"
          >
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} Delete
          </button>
        </div>
      </div>

      {/* Notifications - Hidden in print */}
      {(successMsg || errorMsg) && (
        <div className="space-y-2 print:hidden">
          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-xs text-emerald-800">
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-100 p-4 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      )}

      {/* Main Two-Pane Panel Grid */}
      <div className="grid gap-6 lg:grid-cols-12 print:block print:p-0">
        {/* Left Side: Client Specifications Summary - Hidden in print */}
        <div className="space-y-6 lg:col-span-4 print:hidden">
          {/* Settings & Status Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
              Proposal Metadata
            </h3>
            
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Proposal Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm text-slate-800 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Document Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProposalStatus)}
                  className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm text-slate-800 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary bg-white"
                >
                  <option value="Draft">Draft</option>
                  <option value="Ready">Ready</option>
                  <option value="Sent">Sent</option>
                  <option value="Accepted">Accepted</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>
          </div>

          {/* Client Info Card */}
          {lead && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
                Client Specifications
              </h3>
              
              <div className="space-y-3.5">
                <div className="flex items-start gap-3">
                  <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Client Name</span>
                    <span className="text-sm font-semibold text-slate-800">{lead.full_name}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Building2 className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Company</span>
                    <span className="text-sm font-semibold text-slate-800">{lead.company || "No Company Specified"}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Briefcase className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Requested Service</span>
                    <span className="text-sm font-semibold text-slate-800">{lead.service_required}</span>
                  </div>
                </div>

                {lead.budget && (
                  <div className="flex items-start gap-3">
                    <DollarSign className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Stated Budget</span>
                      <span className="text-sm font-bold text-slate-800">
                        {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(lead.budget)}
                      </span>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider mb-1">Stated Requirements</span>
                  <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs text-slate-650 max-h-36 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {lead.requirements || "No specific requirement logs provided."}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Regeneration Actions */}
          <div className="bg-gradient-to-br from-violet-500/5 to-indigo-500/5 border border-violet-500/10 rounded-2xl p-5 shadow-sm space-y-4">
            <h4 className="font-bold text-violet-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> AI Revision Engine
            </h4>
            <p className="text-slate-500 text-xs leading-relaxed">
              If client requirements have changed, you can trigger a full proposal rewrite. This updates the proposal text utilizing the lead requirements dossier.
            </p>
            <button
              disabled={regenerating}
              onClick={handleRegenerate}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-violet-650 hover:bg-violet-700 text-white py-2 px-3 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-sm shadow-violet-600/10"
            >
              {regenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Regenerate Proposal
            </button>
          </div>
        </div>

        {/* Right Side: Large Proposal Editor / Viewer */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-[700px] lg:col-span-8 print:border-none print:shadow-none print:h-auto print:block">
          {/* Editor Header Toolbar - Hidden in print */}
          <div className="bg-slate-50 border-b border-slate-100 p-4 flex items-center justify-between shrink-0 print:hidden">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPreviewMode(false)}
                className={`py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  !previewMode ? "bg-white border border-slate-200 text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-850"
                }`}
              >
                <Edit3 className="h-3.5 w-3.5 inline mr-1.5" /> Edit Markdown
              </button>
              <button
                onClick={() => setPreviewMode(true)}
                className={`py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  previewMode ? "bg-white border border-slate-200 text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-850"
                }`}
              >
                <Eye className="h-3.5 w-3.5 inline mr-1.5" /> Preview Draft
              </button>
            </div>
            
            <div className="text-[10px] text-slate-400 font-medium">
              Format: Markdown Supported
            </div>
          </div>

          {/* Document Content Area */}
          <div className="flex-1 overflow-y-auto p-8 print:p-0 print:block">
            {previewMode ? (
              /* Draft Preview View - Print Layout formatted */
              <div className="max-w-2xl mx-auto prose prose-slate font-sans print:max-w-none print:p-0">
                {renderMarkdownPreview(content)}
              </div>
            ) : (
              /* Markdown Raw Editor - Hidden in print */
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="# Business Proposal Title..."
                className="w-full h-full bg-slate-950/5 font-mono text-xs text-slate-800 border-none outline-none focus:outline-none p-4 rounded-xl resize-none leading-relaxed focus:ring-1 focus:ring-primary/20 print:hidden"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
