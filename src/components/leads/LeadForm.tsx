"use client";

import React, { useState, useEffect } from "react";
import { Lead, LeadInput, LeadStatus, LeadScore } from "@/types/lead";
import { validateLead, ValidationErrors } from "@/lib/validations/lead";
import { X, Loader2 } from "lucide-react";

interface LeadFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: LeadInput) => Promise<void>;
  initialData?: Lead | null;
}

export default function LeadForm({
  isOpen,
  onClose,
  onSubmit,
  initialData
}: LeadFormProps) {
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceRequired, setServiceRequired] = useState("Website Development");
  const [requirements, setRequirements] = useState("");
  const [budget, setBudget] = useState("");
  const [source, setSource] = useState("Website");
  const [status, setStatus] = useState<LeadStatus>("New");
  const [leadScore, setLeadScore] = useState<LeadScore>(null);
  
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFullName(initialData.full_name || "");
      setCompany(initialData.company || "");
      setEmail(initialData.email || "");
      setPhone(initialData.phone || "");
      setServiceRequired(initialData.service_required || "Website Development");
      setRequirements(initialData.requirements || "");
      setBudget(initialData.budget?.toString() || "");
      setSource(initialData.source || "Website");
      setStatus(initialData.status || "New");
      setLeadScore(initialData.lead_score);
    } else {
      setFullName("");
      setCompany("");
      setEmail("");
      setPhone("");
      setServiceRequired("Website Development");
      setRequirements("");
      setBudget("");
      setSource("Website");
      setStatus("New");
      setLeadScore(null);
    }
    setErrors({});
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const formData: LeadInput = {
      full_name: fullName,
      company: company || undefined,
      email,
      phone: phone || undefined,
      service_required: serviceRequired,
      requirements: requirements || undefined,
      budget: budget ? Number(budget) : undefined,
      source: source || undefined,
      status,
      lead_score: leadScore,
    };

    if (initialData) {
      formData.id = initialData.id;
      formData.ai_summary = initialData.ai_summary;
      formData.recommended_action = initialData.recommended_action;
    }

    // Client-side validation check
    const validationErrors = validateLead(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(formData);
      onClose();
    } catch (err) {
      console.error("Form submit error:", err);
      setErrors({ full_name: "Failed to save lead. Please check inputs." });
    } finally {
      setSubmitting(false);
    }
  };

  const services = [
    "Website Development",
    "SEO",
    "Google Ads",
    "Social Media Marketing",
    "Branding",
    "Content Creation",
    "CRM Automation",
  ];

  const statuses: LeadStatus[] = [
    "New",
    "Contacted",
    "Qualified",
    "Proposal Sent",
    "Negotiation",
    "Won",
    "Lost",
  ];

  const sources = [
    "Website",
    "Referral",
    "Google Search",
    "Social Media",
    "LinkedIn",
    "Cold Outreach",
    "Other",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-6 shrink-0">
          <h3 className="text-lg font-bold text-slate-900">
            {initialData ? "Edit Lead Record" : "Capture New Lead"}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Full Name */}
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="fullName" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Full Name *
              </label>
              <input
                type="text"
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`block w-full rounded-xl border py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                  ${errors.full_name ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-200"}
                `}
                placeholder="Sarah Connor"
              />
              {errors.full_name && <p className="text-xs text-destructive mt-1">{errors.full_name}</p>}
            </div>

            {/* Company */}
            <div className="space-y-1.5">
              <label htmlFor="company" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Company Name
              </label>
              <input
                type="text"
                id="company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                placeholder="Cyberdyne Systems"
              />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="formEmail" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Email Address *
              </label>
              <input
                type="email"
                id="formEmail"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`block w-full rounded-xl border py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                  ${errors.email ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-200"}
                `}
                placeholder="sconnor@company.com"
              />
              {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <label htmlFor="formPhone" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Phone Number
              </label>
              <input
                type="text"
                id="formPhone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`block w-full rounded-xl border py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                  ${errors.phone ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-200"}
                `}
                placeholder="+1 (555) 000-0000"
              />
              {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
            </div>

            {/* Budget */}
            <div className="space-y-1.5">
              <label htmlFor="formBudget" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Budget (USD)
              </label>
              <input
                type="number"
                id="formBudget"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className={`block w-full rounded-xl border py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                  ${errors.budget ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-200"}
                `}
                placeholder="10000"
                min="0"
              />
              {errors.budget && <p className="text-xs text-destructive mt-1">{errors.budget}</p>}
            </div>

            {/* Service Required */}
            <div className="space-y-1.5">
              <label htmlFor="formService" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Service Required *
              </label>
              <select
                id="formService"
                value={serviceRequired}
                onChange={(e) => setServiceRequired(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white"
              >
                {services.map((svc) => (
                  <option key={svc} value={svc}>
                    {svc}
                  </option>
                ))}
              </select>
            </div>

            {/* Source */}
            <div className="space-y-1.5">
              <label htmlFor="formSource" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Lead Source
              </label>
              <select
                id="formSource"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white"
              >
                {sources.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div className="space-y-1.5">
              <label htmlFor="formStatus" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Pipeline Status
              </label>
              <select
                id="formStatus"
                value={status}
                onChange={(e) => setStatus(e.target.value as LeadStatus)}
                className="block w-full rounded-xl border border-slate-200 py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white"
              >
                {statuses.map((stat) => (
                  <option key={stat} value={stat}>
                    {stat}
                  </option>
                ))}
              </select>
            </div>

            {/* Lead Score (Enabled in form when editing or available) */}
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="formScore" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Lead Priority Score (Demo Override)
              </label>
              <select
                id="formScore"
                value={leadScore || ""}
                onChange={(e) => setLeadScore((e.target.value || null) as LeadScore)}
                className="block w-full rounded-xl border border-slate-200 py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white"
              >
                <option value="">Pending AI Scoring</option>
                <option value="Hot">Hot</option>
                <option value="Warm">Warm</option>
                <option value="Cold">Cold</option>
              </select>
            </div>

            {/* Requirements Textarea */}
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="formReqs" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Detailed Requirements
              </label>
              <textarea
                id="formReqs"
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                rows={3}
                className="block w-full rounded-xl border border-slate-200 py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                placeholder="Client requirements, timelines, goals..."
              />
            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 py-2.5 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 focus:outline-none transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center rounded-xl bg-primary py-2.5 px-4 text-sm font-semibold text-white hover:bg-primary/95 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                "Save Lead"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
