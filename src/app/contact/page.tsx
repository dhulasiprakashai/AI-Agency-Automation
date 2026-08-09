"use client";

import React, { useState } from "react";
import { createLead } from "@/lib/supabase/leads";
import { LeadInput } from "@/types/lead";
import { validateLead } from "@/lib/validations/lead";
import {
  Sparkles,
  LayoutDashboard,
  Mail,
  User,
  Building2,
  Phone,
  Briefcase,
  DollarSign,
  FileText,
  Loader2,
  CheckCircle,
  ArrowRight
} from "lucide-react";

export default function ContactPage() {
  // Input States
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceRequired, setServiceRequired] = useState("Website Development");
  const [requirements, setRequirements] = useState("");
  const [budget, setBudget] = useState("");

  // UI States
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const services = [
    "Website Development",
    "SEO",
    "Google Ads",
    "Social Media Marketing",
    "Branding",
    "Content Creation",
    "CRM Automation",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const formData: LeadInput = {
      full_name: fullName,
      company: company || undefined,
      email,
      phone: phone || undefined,
      service_required: serviceRequired,
      requirements: requirements || undefined,
      budget: budget ? Number(budget) : undefined,
      status: "New",
      source: "Website",
    };

    // Run client-side validation
    const errors: Record<string, string> = {};
    const baseErrors = validateLead(formData);

    // Copy base validations
    Object.entries(baseErrors).forEach(([key, val]) => {
      if (val) errors[key] = val;
    });

    // Custom check for requirements on public form
    if (!requirements || requirements.trim().length < 10) {
      errors.requirements = "Please describe your project requirements in at least 10 characters.";
    }

    // Check if budget is provided
    if (!budget) {
      errors.budget = "Please specify an estimated budget.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const created = await createLead(formData);
      
      // Trigger automated workflows in the background
      try {
        const { AutomationEngine } = await import("@/lib/automation/engine");
        await AutomationEngine.trigger("Lead Created", created);
      } catch (autoErr) {
        console.error("Automation error:", autoErr);
      }

      setSubmitted(true);
    } catch (err: any) {
      console.error(err);
      setSubmitError(err.message || "Failed to submit lead request. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-radial from-slate-900 via-slate-950 to-black px-4 py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background grid effect */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-35" />

      <div className="relative w-full max-w-xl space-y-8">
        {/* Page Header */}
        <div className="flex flex-col items-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/30 ring-1 ring-white/10">
            <LayoutDashboard className="h-6 w-6 text-white" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Get a Quote
          </h2>
          <p className="mt-2 text-center text-sm text-slate-400 max-w-sm">
            Let us know about your project requirements and we will design an automated solution tailored for you.
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
          {submitError && (
            <div className="mb-6 rounded-lg bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive-foreground">
              {submitError}
            </div>
          )}

          {submitted ? (
            /* Success State */
            <div className="text-center py-8 space-y-6 animate-in zoom-in-95 duration-300">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <CheckCircle className="h-8 w-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white">Submission Confirmed</h3>
                <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  Thank you. Your request has been submitted successfully. Our AI operations engine will review your requirements and follow up shortly.
                </p>
              </div>
              <div className="pt-4">
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setFullName("");
                    setCompany("");
                    setEmail("");
                    setPhone("");
                    setRequirements("");
                    setBudget("");
                  }}
                  className="inline-flex items-center justify-center rounded-xl bg-primary hover:bg-primary/95 text-white py-2.5 px-6 text-sm font-semibold transition-all duration-200 cursor-pointer"
                >
                  Submit Another Quote <ArrowRight className="ml-2 h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Form Fields */
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Full Name */}
                <div className="sm:col-span-2 space-y-2">
                  <label htmlFor="quoteName" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Full Name *
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <User className="h-4 w-4" />
                    </div>
                    <input
                      id="quoteName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className={`block w-full rounded-xl border bg-slate-950/50 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                        ${fieldErrors.full_name ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-800"}
                      `}
                      placeholder="Bruce Wayne"
                    />
                  </div>
                  {fieldErrors.full_name && (
                    <p className="text-xs text-destructive mt-1">{fieldErrors.full_name}</p>
                  )}
                </div>

                {/* Company Name */}
                <div className="space-y-2">
                  <label htmlFor="quoteCompany" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Company Name
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <input
                      id="quoteCompany"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                      placeholder="Wayne Enterprises"
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className="space-y-2">
                  <label htmlFor="quoteEmail" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Email Address *
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <Mail className="h-4 w-4" />
                    </div>
                    <input
                      id="quoteEmail"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`block w-full rounded-xl border bg-slate-950/50 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                        ${fieldErrors.email ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-800"}
                      `}
                      placeholder="bwayne@waynecorp.com"
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="text-xs text-destructive mt-1">{fieldErrors.email}</p>
                  )}
                </div>

                {/* Phone Number */}
                <div className="space-y-2">
                  <label htmlFor="quotePhone" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Phone Number
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <Phone className="h-4 w-4" />
                    </div>
                    <input
                      id="quotePhone"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={`block w-full rounded-xl border bg-slate-950/50 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                        ${fieldErrors.phone ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-800"}
                      `}
                      placeholder="+1 (555) 999-1111"
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="text-xs text-destructive mt-1">{fieldErrors.phone}</p>
                  )}
                </div>

                {/* Service Required */}
                <div className="space-y-2">
                  <label htmlFor="quoteService" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Service Required *
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <Briefcase className="h-4 w-4" />
                    </div>
                    <select
                      id="quoteService"
                      value={serviceRequired}
                      onChange={(e) => setServiceRequired(e.target.value)}
                      className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-3 text-sm text-white shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary appearance-none select-none"
                    >
                      {services.map((svc) => (
                        <option key={svc} value={svc} className="bg-slate-900">
                          {svc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Budget */}
                <div className="space-y-2">
                  <label htmlFor="quoteBudget" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Project Budget (USD) *
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <DollarSign className="h-4 w-4" />
                    </div>
                    <input
                      id="quoteBudget"
                      type="number"
                      required
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className={`block w-full rounded-xl border bg-slate-950/50 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                        ${fieldErrors.budget ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-800"}
                      `}
                      placeholder="15000"
                      min="0"
                    />
                  </div>
                  {fieldErrors.budget && (
                    <p className="text-xs text-destructive mt-1">{fieldErrors.budget}</p>
                  )}
                </div>

                {/* Project Requirements */}
                <div className="sm:col-span-2 space-y-2">
                  <label htmlFor="quoteReqs" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Project Requirements *
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute top-3 left-3 text-slate-500">
                      <FileText className="h-4 w-4" />
                    </div>
                    <textarea
                      id="quoteReqs"
                      required
                      value={requirements}
                      onChange={(e) => setRequirements(e.target.value)}
                      rows={4}
                      className={`block w-full rounded-xl border bg-slate-950/50 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary
                        ${fieldErrors.requirements ? "border-destructive focus:ring-destructive focus:border-destructive" : "border-slate-800"}
                      `}
                      placeholder="Describe your goals, targets, features and timeline requirements..."
                    />
                  </div>
                  {fieldErrors.requirements && (
                    <p className="text-xs text-destructive mt-1">{fieldErrors.requirements}</p>
                  )}
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="group relative flex w-full justify-center rounded-xl bg-primary py-3 px-4 text-sm font-semibold text-white hover:bg-primary/95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-slate-950 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    "Submit Request"
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
