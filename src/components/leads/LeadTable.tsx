"use client";

import React from "react";
import { Lead } from "@/types/lead";
import { Eye, Edit2, Trash2, Flame, HelpCircle } from "lucide-react";

interface LeadTableProps {
  leads: Lead[];
  onViewDetails: (lead: Lead) => void;
  onEdit: (lead: Lead) => void;
  onDelete: (id: string) => void;
}

export default function LeadTable({
  leads,
  onViewDetails,
  onEdit,
  onDelete
}: LeadTableProps) {
  const getScoreBadge = (score: Lead["lead_score"]) => {
    switch (score) {
      case "Hot":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
            <Flame className="h-3 w-3 fill-amber-500 text-amber-500" /> Hot
          </span>
        );
      case "Warm":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800 border border-blue-200">
            Warm
          </span>
        );
      case "Cold":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600 border border-slate-200">
            Cold
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 border border-dashed border-slate-300 px-2 py-1 text-xs font-medium text-slate-400">
            <HelpCircle className="h-3 w-3 text-slate-300" /> Pending
          </span>
        );
    }
  };

  const getStatusBadge = (status: Lead["status"]) => {
    switch (status) {
      case "New":
        return (
          <span className="inline-flex rounded-full bg-blue-50 border border-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
            New
          </span>
        );
      case "Contacted":
        return (
          <span className="inline-flex rounded-full bg-sky-50 border border-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
            Contacted
          </span>
        );
      case "Qualified":
        return (
          <span className="inline-flex rounded-full bg-violet-50 border border-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
            Qualified
          </span>
        );
      case "Proposal Sent":
        return (
          <span className="inline-flex rounded-full bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            Proposal Sent
          </span>
        );
      case "Negotiation":
        return (
          <span className="inline-flex rounded-full bg-amber-50 border border-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
            Negotiation
          </span>
        );
      case "Won":
        return (
          <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            Won
          </span>
        );
      case "Lost":
        return (
          <span className="inline-flex rounded-full bg-rose-50 border border-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
            Lost
          </span>
        );
      default:
        return (
          <span className="inline-flex rounded-full bg-slate-50 border border-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {status}
          </span>
        );
    }
  };

  const formatBudget = (budget?: number) => {
    if (budget === undefined || budget === null) return "—";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(budget);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm text-slate-700">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <th className="py-3.5 px-6">Lead Name</th>
            <th className="py-3.5 px-4">Company</th>
            <th className="py-3.5 px-4">Email</th>
            <th className="py-3.5 px-4">Service Required</th>
            <th className="py-3.5 px-4 text-right">Budget</th>
            <th className="py-3.5 px-4 text-center">Score</th>
            <th className="py-3.5 px-4 text-center">Status</th>
            <th className="py-3.5 px-4">Created Date</th>
            <th className="py-3.5 px-6 text-center">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {leads.map((lead) => (
            <tr key={lead.id} className="hover:bg-slate-50/50 transition-colors">
              <td className="py-4 px-6 font-semibold text-slate-900">{lead.full_name}</td>
              <td className="py-4 px-4 text-slate-500">{lead.company || "—"}</td>
              <td className="py-4 px-4 text-slate-500 font-mono text-xs">{lead.email}</td>
              <td className="py-4 px-4">
                <span className="text-slate-800 font-medium">{lead.service_required}</span>
              </td>
              <td className="py-4 px-4 text-right font-medium text-slate-900">
                {formatBudget(lead.budget)}
              </td>
              <td className="py-4 px-4 text-center">{getScoreBadge(lead.lead_score)}</td>
              <td className="py-4 px-4 text-center">{getStatusBadge(lead.status)}</td>
              <td className="py-4 px-4 text-slate-400 text-xs">
                {formatDate(lead.created_at)}
              </td>
              <td className="py-4 px-6 text-center">
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={() => onViewDetails(lead)}
                    className="p-1 rounded-md text-slate-400 hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer"
                    title="View Details"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onEdit(lead)}
                    className="p-1 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                    title="Edit Lead"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onDelete(lead.id)}
                    className="p-1 rounded-md text-slate-400 hover:text-destructive hover:bg-destructive/5 transition-colors cursor-pointer"
                    title="Delete Lead"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
