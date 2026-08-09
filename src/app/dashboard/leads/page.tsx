"use client";

import React, { useState, useEffect } from "react";
import { getLeads, createLead, updateLead, deleteLead, isSupabaseConfigured } from "@/lib/supabase/leads";
import { Lead, LeadInput, LeadStatus, LeadScore } from "@/types/lead";
import LeadTable from "@/components/leads/LeadTable";
import LeadForm from "@/components/leads/LeadForm";
import LeadDetails from "@/components/leads/LeadDetails";
import {
  Plus,
  Search,
  SlidersHorizontal,
  RotateCcw,
  Loader2,
  AlertCircle,
  CheckCircle,
  Database,
  Eye,
  Info
} from "lucide-react";

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filteredLeads, setFilteredLeads] = useState<Lead[]>([]);
  
  // Filter States
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scoreFilter, setScoreFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");

  // UI States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbMode, setDbMode] = useState<"Supabase" | "Demo">("Demo");

  // Notifications
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDbMode(isSupabaseConfigured() ? "Supabase" : "Demo");
    fetchLeadsData();
  }, []);

  useEffect(() => {
    // Run client side filtering
    let result = [...leads];

    if (search.trim() !== "") {
      const query = search.toLowerCase();
      result = result.filter(
        (lead) =>
          lead.full_name.toLowerCase().includes(query) ||
          (lead.company && lead.company.toLowerCase().includes(query)) ||
          lead.email.toLowerCase().includes(query)
      );
    }

    if (statusFilter !== "all") {
      result = result.filter((lead) => lead.status === statusFilter);
    }

    if (scoreFilter !== "all") {
      if (scoreFilter === "Pending") {
        result = result.filter((lead) => lead.lead_score === null);
      } else {
        result = result.filter((lead) => lead.lead_score === scoreFilter);
      }
    }

    if (serviceFilter !== "all") {
      result = result.filter((lead) => lead.service_required === serviceFilter);
    }

    setFilteredLeads(result);
  }, [leads, search, statusFilter, scoreFilter, serviceFilter]);

  const fetchLeadsData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await getLeads();
      setLeads(data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to retrieve leads records from backend.");
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleFormSubmit = async (data: LeadInput) => {
    setErrorMsg(null);
    try {
      if (data.id) {
        // Update
        const updated = await updateLead(data.id, data);
        setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        showSuccess(`Lead "${updated.full_name}" updated successfully.`);
        // Sync active lead in details view if open
        if (activeLead && activeLead.id === updated.id) {
          setActiveLead(updated);
        }
      } else {
        // Create
        const created = await createLead(data);
        setLeads((prev) => [created, ...prev]);
        showSuccess(`Lead "${created.full_name}" captured successfully.`);
        
        // Trigger automated workflows in the background
        try {
          const { AutomationEngine } = await import("@/lib/automation/engine");
          await AutomationEngine.trigger("Lead Created", created);
          // Re-load leads to fetch update properties (AI lead score, intent, etc.)
          const refreshed = await getLeads();
          setLeads(refreshed);
        } catch (autoErr) {
          console.error("Automation error:", autoErr);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Could not save lead record. Please try again.");
      throw err;
    }
  };

  const handleDeleteLead = async (id: string) => {
    const leadToDelete = leads.find((l) => l.id === id);
    if (!leadToDelete) return;

    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete lead record "${leadToDelete.full_name}"?`
    );
    if (!confirmDelete) return;

    setErrorMsg(null);
    try {
      await deleteLead(id);
      setLeads((prev) => prev.filter((l) => l.id !== id));
      showSuccess(`Lead record deleted successfully.`);
      if (activeLead && activeLead.id === id) {
        setIsDetailsOpen(false);
        setActiveLead(null);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to delete lead from repository.");
    }
  };

  const handleOpenEdit = (lead: Lead) => {
    setActiveLead(lead);
    setIsFormOpen(true);
  };

  const handleOpenDetails = (lead: Lead) => {
    setActiveLead(lead);
    setIsDetailsOpen(true);
  };

  const handleOpenCreate = () => {
    setActiveLead(null);
    setIsFormOpen(true);
  };

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setScoreFilter("all");
    setServiceFilter("all");
  };

  // Helper arrays for filters
  const statuses: LeadStatus[] = ["New", "Contacted", "Qualified", "Proposal Sent", "Negotiation", "Won", "Lost"];
  const scores = ["Hot", "Warm", "Cold", "Pending"];
  const services = ["Website Development", "SEO", "Google Ads", "Social Media Marketing", "Branding", "Content Creation", "CRM Automation"];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner and Summary Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-800">Lead Pipeline</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
              <Database className="h-3 w-3" /> {dbMode} Mode
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Capture, analyze, and nurture prospective clients. Total leads in system: <span className="font-semibold text-slate-700">{leads.length}</span>
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/95 text-white py-2.5 px-4 text-sm font-semibold shadow-sm shadow-primary/10 transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add Lead Record
        </button>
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

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" /> Filter Criteria
          </span>
          {(search || statusFilter !== "all" || scoreFilter !== "all" || serviceFilter !== "all") && (
            <button
              onClick={handleClearFilters}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Clear Filters
            </button>
          )}
        </div>
        
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, company, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-800 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm text-slate-800 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary bg-white"
          >
            <option value="all">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>

          {/* Score Filter */}
          <select
            value={scoreFilter}
            onChange={(e) => setScoreFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm text-slate-800 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary bg-white"
          >
            <option value="all">All Priority Scores</option>
            {scores.map((s) => (
              <option key={s} value={s}>
                Score: {s}
              </option>
            ))}
          </select>

          {/* Service Filter */}
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm text-slate-800 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary bg-white"
          >
            <option value="all">All Services</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main CRM Table/Grid Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
            <p className="font-medium text-sm">Consulting lead records database...</p>
          </div>
        ) : filteredLeads.length > 0 ? (
          <LeadTable
            leads={filteredLeads}
            onViewDetails={handleOpenDetails}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteLead}
          />
        ) : (
          <div className="p-16 text-center max-w-md mx-auto">
            <div className="h-12 w-12 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <Eye className="h-6 w-6" />
            </div>
            <h4 className="text-base font-bold text-slate-800">No leads match filter parameters</h4>
            <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
              Try adjusting your text search terms or reset the dropdown selects. If no leads are in the system, you can add a new one.
            </p>
            <button
              onClick={handleClearFilters}
              className="mt-4 rounded-xl border border-slate-200 py-2 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Interactive Overlays */}
      <LeadForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={activeLead}
      />
      <LeadDetails
        isOpen={isDetailsOpen}
        lead={activeLead}
        onClose={() => setIsDetailsOpen(false)}
        onEdit={handleOpenEdit}
        onUpdate={(updatedLead) => {
          setActiveLead(updatedLead);
          setLeads((prev) => prev.map((l) => (l.id === updatedLead.id ? updatedLead : l)));
        }}
      />
    </div>
  );
}
