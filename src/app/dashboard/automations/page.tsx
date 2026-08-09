"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { cloneAutomation, createAutomation, deleteAutomation, getAutomations, updateAutomation, updateAutomationStatus, getAutomationRuns, getAutomationSteps } from "@/lib/supabase/automations";
import { getLeads, isSupabaseConfigured } from "@/lib/supabase/leads";
import { getProposals } from "@/lib/supabase/proposals";
import { AutomationEngine } from "@/lib/automation/engine";
import { Automation, AutomationAction, AutomationActionType, AutomationStatus, ConditionGroup, AutomationRun, AutomationStep } from "@/types/automation";
import { Lead } from "@/types/lead";
import {
  Zap,
  Play,
  Pause,
  History,
  CheckCircle,
  XCircle,
  Plus,
  Loader2,
  Check,
  Send,
  AlertCircle,
  Pencil,
  Trash2,
  Copy,
  Settings,
  CheckSquare,
  Info
} from "lucide-react";

const triggerOptions = ["Lead Created", "Lead Analyzed", "Proposal Status Changed", "Follow-up Due"];
const actionTypes: AutomationActionType[] = ["Analyze Lead", "Update Lead", "Create Follow-up", "Create Notification", "Generate Proposal", "Log Automation"];

function makeEmptyForm(): any {
  return {
    name: "",
    description: "",
    trigger_type: "Lead Created",
    status: "Active" as AutomationStatus,
    conditions_json: { match: "AND", rules: [] } as ConditionGroup,
    actions_json: [{ order: 1, type: "Log Automation" as AutomationActionType, label: "Log Automation" }] as AutomationAction[],
    requires_approval: false,
  };
}

export default function AutomationsPage() {
  const router = useRouter();
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [runsCount, setRunsCount] = useState({ success: 2, failed: 0 });
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [selectedAutomationId, setSelectedAutomationId] = useState<string | null>(null);
  const [formState, setFormState] = useState<any>(makeEmptyForm());
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Selected Workflow Monitoring & Test States
  const [proposals, setProposals] = useState<any[]>([]);
  const [allRuns, setAllRuns] = useState<AutomationRun[]>([]);
  const [selectedRunIdForSteps, setSelectedRunIdForSteps] = useState<string | null>(null);
  const [selectedRunSteps, setSelectedRunSteps] = useState<AutomationStep[]>([]);
  const [loadingSteps, setLoadingSteps] = useState(false);
  const [testLeadId, setTestLeadId] = useState<string>("");
  const [testExecuting, setTestExecuting] = useState(false);
  const [testResult, setTestResult] = useState<any | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  // Manual Trigger Modal state
  const [triggerModalOpen, setTriggerModalOpen] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Automation | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [manualRunSteps, setManualRunSteps] = useState<{ label: string; status: "pending" | "running" | "success" | "failed" }[]>([]);
  const [manualRunError, setManualRunError] = useState("");

  // Simulated Webhook Form state
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [webhookPayload, setWebhookPayload] = useState({
    name: "Wayne Gretzky",
    company: "Edmonton Automation Inc",
    email: "wayne@hockey.ca",
    phone: "555-999-9999",
    service: "CRM Automation",
    requirements: "Need automated lead scoring synced directly from Webhook endpoints.",
    budget: "$15,000 - $20,000"
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const autos = await getAutomations();
      const leadsList = await getLeads();
      const runs = await getAutomationRuns();
      let proposalsList: any[] = [];
      try {
        proposalsList = await getProposals();
      } catch (err) {
        console.error("Failed to load proposals:", err);
      }

      setAutomations(autos);
      setLeads(leadsList);
      setProposals(proposalsList);
      setAllRuns(runs);
      
      const successCount = runs.filter(r => r.status === "Success").length;
      const failedCount = runs.filter(r => r.status === "Failed").length;
      setRunsCount({ success: successCount, failed: failedCount });

      if (leadsList.length > 0) {
        setSelectedLeadId(leadsList[0].id);
        setTestLeadId(prev => prev || leadsList[0].id);
      }

      if (autos.length > 0 && !selectedAutomationId) {
        setSelectedAutomationId(autos[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadRunSteps = async (runId: string) => {
    if (selectedRunIdForSteps === runId) {
      setSelectedRunIdForSteps(null);
      setSelectedRunSteps([]);
      return;
    }
    setSelectedRunIdForSteps(runId);
    setLoadingSteps(true);
    setSelectedRunSteps([]);
    try {
      const steps = await getAutomationSteps(runId);
      setSelectedRunSteps(steps);
    } catch (err) {
      console.error("Failed to load run steps:", err);
    } finally {
      setLoadingSteps(false);
    }
  };

  const handleExecuteTestWorkflow = async (flow: Automation) => {
    if (!flow || !testLeadId) return;
    try {
      setTestExecuting(true);
      setTestResult(null);
      setTestError(null);

      let proposalId = "";
      if (flow.trigger_type.startsWith("Proposal")) {
        const associatedProp = proposals.find(p => p.lead_id === testLeadId);
        if (associatedProp) {
          proposalId = associatedProp.id;
        } else if (proposals.length > 0) {
          proposalId = proposals[0].id;
        }
      }

      if (isSupabaseConfigured()) {
        const res = await fetch(`/api/automations/${flow.id}/run`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId: testLeadId, proposalId }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Manual test run failed");
        }

        const runs = data.runs || [];
        const myRun = runs.find((r: any) => r.automation_id === flow.id);
        
        if (myRun) {
          const steps = await getAutomationSteps(myRun.id);
          setTestResult({
            run: myRun,
            steps
          });
        } else {
          setTestResult({
            skipped: true,
            workflowName: flow.name,
            triggerType: flow.trigger_type,
            leadName: leads.find(l => l.id === testLeadId)?.full_name || "Unknown Lead"
          });
        }
      } else {
        // Demo Mode / local storage fallback
        const targetLead = leads.find(l => l.id === testLeadId);
        if (!targetLead) throw new Error("Target lead not found");

        let targetEntity: any = targetLead;
        if (flow.trigger_type.startsWith("Proposal")) {
          const associatedProp = proposals.find(p => p.lead_id === testLeadId) || proposals[0];
          targetEntity = associatedProp || targetLead;
        }

        const runs = await AutomationEngine.trigger(flow.trigger_type, targetEntity);
        const myRun = runs.find(r => r.automation_id === flow.id);

        if (myRun) {
          const steps = await getAutomationSteps(myRun.id);
          setTestResult({
            run: myRun,
            steps
          });
        } else {
          setTestResult({
            skipped: true,
            workflowName: flow.name,
            triggerType: flow.trigger_type,
            leadName: targetLead.full_name
          });
        }
      }

      await loadData();
    } catch (err: any) {
      console.error(err);
      setTestError(err.message || "An error occurred during testing.");
    } finally {
      setTestExecuting(false);
    }
  };

  const renderConditionsSummary = (conditions: any) => {
    if (!conditions || !Array.isArray(conditions.rules) || conditions.rules.length === 0) {
      return <span className="text-slate-500 italic block mt-1">No condition rules (Fires on all trigger events)</span>;
    }
    const matchMode = conditions.match || "AND";
    return (
      <div className="space-y-1.5 mt-1">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Match Mode: <span className="text-primary font-extrabold">{matchMode}</span>
        </div>
        <div className="space-y-1">
          {conditions.rules.map((rule: any, idx: number) => (
            <div key={idx} className="flex flex-wrap items-center gap-1.5 text-xs text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100/50">
              <span className="font-mono text-slate-600 bg-slate-100 px-1 rounded">{rule.field}</span>
              <span className="text-slate-400 font-semibold">{rule.operator.replace("_", " ")}</span>
              {rule.value !== undefined && rule.value !== "" && (
                <span className="font-semibold text-slate-800 bg-slate-100 px-1 rounded">"{String(rule.value)}"</span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderActionsSummary = (actions: any[]) => {
    if (!Array.isArray(actions) || actions.length === 0) {
      return <span className="text-slate-500 italic block mt-1">No actions defined</span>;
    }
    return (
      <div className="space-y-2 mt-1">
        {actions.map((act: any) => (
          <div key={act.order} className="flex gap-3 items-start bg-white border border-slate-100 rounded-xl p-2.5 shadow-sm">
            <span className="h-5 w-5 shrink-0 rounded-full bg-primary/10 text-[10px] font-bold flex items-center justify-center text-primary mt-0.5">
              {act.order}
            </span>
            <div className="min-w-0">
              <span className="font-semibold text-slate-800 text-xs block">{act.type}</span>
              {act.label && act.label !== act.type && (
                <span className="text-[10px] text-slate-400 block mt-0.5">{act.label}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const handleToggleStatus = async (id: string, currentStatus: Automation["status"]) => {
    try {
      const nextStatus = currentStatus === "Active" ? "Paused" : "Active";
      await updateAutomationStatus(id, nextStatus);
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const validateForm = () => {
    const errors: string[] = [];
    if (!formState.name?.trim()) errors.push("Name is required");
    if (!formState.trigger_type || !triggerOptions.includes(formState.trigger_type)) errors.push("A valid trigger is required");
    if (!Array.isArray(formState.actions_json) || formState.actions_json.length === 0) errors.push("At least one action is required");

    for (const action of formState.actions_json || []) {
      if (!action || !action.type || !actionTypes.includes(action.type)) {
        errors.push("Invalid action type detected");
        break;
      }
    }

    const rules = formState.conditions_json?.rules ?? [];
    for (const rule of rules) {
      if (!rule || !rule.field || !rule.operator) {
        errors.push("Invalid condition detected");
        break;
      }
    }

    return errors;
  };

  const openCreateDialog = () => {
    setFormMode("create");
    setSelectedAutomationId(null);
    setFormState(makeEmptyForm());
    setFormErrors([]);
    setErrorMessage(null);
    setSuccessMessage(null);
    setFormOpen(true);
  };

  const openEditDialog = (flow: Automation) => {
    setFormMode("edit");
    setSelectedAutomationId(flow.id);
    setFormState({
      name: flow.name,
      description: flow.description || "",
      trigger_type: flow.trigger_type,
      status: flow.status,
      conditions_json: flow.conditions_json && typeof flow.conditions_json === "object" ? flow.conditions_json : { match: "AND", rules: [] },
      actions_json: Array.isArray(flow.actions_json) ? flow.actions_json : [],
      requires_approval: !!flow.requires_approval,
    });
    setFormErrors([]);
    setErrorMessage(null);
    setSuccessMessage(null);
    setFormOpen(true);
  };

  const saveForm = async () => {
    const errors = validateForm();
    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formState.name.trim(),
        description: formState.description?.trim() || "",
        trigger_type: formState.trigger_type,
        status: formState.status,
        conditions_json: formState.conditions_json,
        actions_json: formState.actions_json,
        requires_approval: !!formState.requires_approval,
      };

      if (formMode === "create") {
        await createAutomation(payload);
        setSuccessMessage("Automation created successfully.");
      } else if (selectedAutomationId) {
        await updateAutomation(selectedAutomationId, payload);
        setSuccessMessage("Automation updated successfully.");
      }

      await loadData();
      setFormOpen(false);
    } catch (e: any) {
      setErrorMessage(e?.message || "Unable to save automation.");
    } finally {
      setSaving(false);
    }
  };

  const deleteSelected = async (flow: Automation) => {
    if (flow.id.startsWith("auto-1") || flow.id.startsWith("auto-2") || flow.id.startsWith("auto-3") || flow.id.startsWith("auto-4")) {
      setErrorMessage("System default workflows are protected and cannot be deleted from the dashboard.");
      return;
    }

    if (!window.confirm(`Delete "${flow.name}"? This cannot be undone.`)) return;

    try {
      await deleteAutomation(flow.id);
      await loadData();
      setSuccessMessage("Automation deleted successfully.");
    } catch (e: any) {
      setErrorMessage(e?.message || "Unable to delete automation.");
    }
  };

  const cloneSelected = async (flow: Automation) => {
    try {
      await cloneAutomation(flow.id);
      await loadData();
      setSuccessMessage("Automation cloned successfully.");
    } catch (e: any) {
      setErrorMessage(e?.message || "Unable to clone automation.");
    }
  };

  // Triggers manual step execution simulation
  const handleOpenManualRun = (flow: Automation) => {
    setSelectedWorkflow(flow);
    setManualRunSteps(flow.actions_json.map((act: any) => ({ label: act.label, status: "pending" })));
    setManualRunError("");
    setTriggerModalOpen(true);
  };

  const handleExecuteManualRun = async () => {
    if (!selectedWorkflow || !selectedLeadId) return;
    try {
      setSubmitting("manual");
      setManualRunError("");

      // Simulate visually step-by-step
      const steps = [...manualRunSteps];
      for (let i = 0; i < steps.length; i++) {
        steps[i].status = "running";
        setManualRunSteps([...steps]);
        // Small delay to make workflow execution visual
        await new Promise(resolve => setTimeout(resolve, 600));
        steps[i].status = "success";
        setManualRunSteps([...steps]);
      }

      // Execute actual POST request
      const res = await fetch(`/api/automations/${selectedWorkflow.id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: selectedLeadId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Manual run failed");

      setTimeout(() => {
        setTriggerModalOpen(false);
        loadData();
      }, 1000);

    } catch (e: any) {
      console.error(e);
      setManualRunError(e.message || "Failed manual execution");
      // Mark current running step as failed
      const steps = [...manualRunSteps];
      const runningIdx = steps.findIndex(s => s.status === "running");
      if (runningIdx !== -1) {
        steps[runningIdx].status = "failed";
        setManualRunSteps(steps);
      }
    } finally {
      setSubmitting(null);
    }
  };

  // Simulates inbound Pabbly Webhook post
  const handleEmitWebhook = async () => {
    try {
      setSubmitting("webhook");
      const res = await fetch("/api/webhooks/pabbly", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-pabbly-secret": "" // Blank or matches env settings
        },
        body: JSON.stringify(webhookPayload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Webhook emitter failed");

      setWebhookModalOpen(false);
      await loadData();
      alert(`Webhook sent successfully! Lead created: "${webhookPayload.name}" and automation workflows triggered.`);
    } catch (e: any) {
      alert(`Webhook Error: ${e.message}`);
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Workflow Engines</h2>
          <p className="text-sm text-slate-500">Configure trigger events, automation actions, and view audit history.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={openCreateDialog}
            className="flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Create Automation
          </button>
          <button
            onClick={() => setWebhookModalOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" /> Emit Mock Webhook
          </button>
          <button
            onClick={() => router.push("/dashboard/automations/logs")}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <History className="h-4 w-4" /> Operations Log
          </button>
        </div>
      </div>

      {(successMessage || errorMessage) && (
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          {successMessage && <div className="text-sm font-semibold text-emerald-700">{successMessage}</div>}
          {errorMessage && <div className="text-sm font-semibold text-rose-700">{errorMessage}</div>}
        </div>
      )}

      {/* Health / Stat Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Workflows</h3>
          <p className="text-3xl font-extrabold text-slate-800 mt-2">
            {automations.filter(a => a.status === "Active").length} / {automations.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Successful Runs</h3>
          <p className="text-3xl font-extrabold text-emerald-600 mt-2">{runsCount.success}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-semibold text-rose-600 uppercase tracking-wider">Failed Runs</h3>
          <p className="text-3xl font-extrabold text-rose-600 mt-2">{runsCount.failed}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Pending Approvals</h3>
          <p className="text-3xl font-extrabold text-amber-600 mt-2">
            {automations.filter(a => a.requires_approval).length}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Workflows List */}
          <div className="lg:col-span-2 space-y-4">
            {automations.map((flow) => {
              const isActive = flow.status === "Active";
              const isSelected = selectedAutomationId === flow.id;
              return (
                <div
                  key={flow.id}
                  onClick={() => setSelectedAutomationId(flow.id)}
                  className={`bg-white border rounded-2xl p-5 shadow-sm flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/20"
                      : isActive
                      ? "border-slate-200 hover:shadow-md"
                      : "border-slate-100 opacity-70"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        isActive 
                          ? "bg-emerald-50 text-emerald-700" 
                          : flow.status === "Paused" 
                          ? "bg-amber-50 text-amber-700" 
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-amber-500"}`} />
                        {flow.status}
                      </span>
                      {isSelected && (
                        <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                          Selected
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleStatus(flow.id, flow.status)}
                        className="text-slate-400 hover:text-slate-800 p-1.5 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title={isActive ? "Pause workflow" : "Activate workflow"}
                      >
                        {isActive ? <Pause className="h-4 w-4 text-amber-600" /> : <Play className="h-4 w-4 text-emerald-600" />}
                      </button>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-800 mt-2.5">{flow.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{flow.description}</p>

                  <div className="border-t border-slate-100 pt-3 mt-4 flex items-center justify-between" onClick={e => e.stopPropagation()}>
                    <div className="text-[10px] text-slate-400 font-medium">
                      <span>Trigger: <strong>{flow.trigger_type}</strong></span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button onClick={() => openEditDialog(flow)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => cloneSelected(flow)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="Clone"><Copy className="h-3.5 w-3.5" /></button>
                      <button onClick={() => deleteSelected(flow)} disabled={flow.id.startsWith("auto-") && flow.id.length < 6} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 disabled:opacity-50" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Workflow Monitoring & Details Surface */}
          <div className="lg:col-span-1">
            {(() => {
              const selectedFlow = automations.find(a => a.id === selectedAutomationId);
              if (!selectedFlow) {
                return (
                  <div className="bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl p-8 text-center sticky top-6">
                    <AlertCircle className="h-8 w-8 text-slate-300 mx-auto" />
                    <h3 className="text-sm font-bold text-slate-700 mt-3">No workflow selected</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Select a workflow from the list to view its real-time monitoring details, execute test runs, and view steps checklists.
                    </p>
                  </div>
                );
              }

              const flowRuns = allRuns.filter(r => r.automation_id === selectedFlow.id);

              return (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-6 sticky top-6 max-h-[85vh] overflow-y-auto">
                  {/* Selected Flow Header */}
                  <div>
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold text-slate-800">Workflow Monitor</h3>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        selectedFlow.status === "Active" 
                          ? "bg-emerald-50 text-emerald-700" 
                          : "bg-amber-50 text-amber-700"
                      }`}>
                        {selectedFlow.status}
                      </span>
                    </div>
                    <h4 className="text-base font-extrabold text-slate-900 mt-2">{selectedFlow.name}</h4>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{selectedFlow.description}</p>
                  </div>

                  {/* Settings / Trigger */}
                  <div className="grid grid-cols-2 gap-3 text-xs border-t border-slate-100 pt-4">
                    <div>
                      <span className="text-slate-400 font-semibold block">Trigger Event:</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5 shrink-0">
                        <Zap className="h-3.5 w-3.5 text-primary" /> {selectedFlow.trigger_type}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block">Requires Approval:</span>
                      <span className={`font-bold block mt-0.5 ${selectedFlow.requires_approval ? "text-amber-600" : "text-slate-600"}`}>
                        {selectedFlow.requires_approval ? "Yes (Checkpoint)" : "No (Auto)"}
                      </span>
                    </div>
                  </div>

                  {/* Conditions Details */}
                  <div className="border-t border-slate-100 pt-4">
                    <span className="text-xs font-bold text-slate-500 block mb-2">Preconditions Rules:</span>
                    {renderConditionsSummary(selectedFlow.conditions_json)}
                  </div>

                  {/* Actions Sequence Details */}
                  <div className="border-t border-slate-100 pt-4">
                    <span className="text-xs font-bold text-slate-500 block mb-2.5">Ordered Actions Sequence:</span>
                    {renderActionsSummary(selectedFlow.actions_json)}
                  </div>

                  {/* Test Workflow Section */}
                  <div className="border-t border-slate-100 pt-4 space-y-3.5 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                        <Play className="h-4 w-4 text-emerald-500" /> Run Test Execution
                      </span>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Test this workflow manually by injecting a representative lead entity.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Select Representative Lead:
                      </label>
                      <select
                        value={testLeadId}
                        onChange={(e) => setTestLeadId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 p-2.5 text-xs bg-white focus:outline-none focus:border-primary"
                      >
                        <option value="">-- Select Target Lead --</option>
                        {leads.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.full_name} ({l.company || "No Company"})
                          </option>
                        ))}
                      </select>
                    </div>

                    {testError && (
                      <div className="flex gap-2 rounded-xl bg-rose-50 border border-rose-100 p-2.5 text-rose-800 text-[10px] leading-normal font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{testError}</span>
                      </div>
                    )}

                    <button
                      onClick={() => handleExecuteTestWorkflow(selectedFlow)}
                      disabled={testExecuting || !testLeadId}
                      className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 px-4 py-2.5 text-xs font-bold shadow-md shadow-slate-900/10 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed disabled:shadow-none transition-all cursor-pointer"
                    >
                      {testExecuting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Running Test...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 shrink-0" /> Execute Test Workflow
                        </>
                      )}
                    </button>
                  </div>

                  {/* Test Execution Result */}
                  {testResult && (
                    <div className="border-t border-slate-100 pt-4 space-y-3 animate-in fade-in duration-200">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-800">Test Execution Result</span>
                        <button
                          onClick={() => setTestResult(null)}
                          className="text-[10px] text-slate-400 hover:text-slate-600 font-bold border border-slate-200 px-1.5 py-0.5 rounded hover:bg-slate-50"
                        >
                          Clear
                        </button>
                      </div>

                      {testResult.skipped ? (
                        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2 text-xs">
                          <div className="flex items-center gap-1.5 text-amber-700 font-bold">
                            <Info className="h-4 w-4" /> Workflow Execution Skipped
                          </div>
                          <p className="text-[11px] text-slate-600 leading-normal">
                            The engine analyzed trigger <strong className="text-slate-800">"{testResult.triggerType}"</strong> for lead <strong className="text-slate-800">"{testResult.leadName}"</strong>, but the workflow <strong className="text-slate-800">"{testResult.workflowName}"</strong> was skipped because conditions were not met or duplicate protection was triggered.
                          </p>
                        </div>
                      ) : (
                        <div className={`rounded-xl border p-3.5 space-y-3 text-xs ${
                          testResult.run.status === "Success"
                            ? "border-emerald-200 bg-emerald-50/30"
                            : "border-rose-200 bg-rose-50/30"
                        }`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 font-bold">
                              {testResult.run.status === "Success" ? (
                                <CheckCircle className="h-4.5 w-4.5 text-emerald-500" />
                              ) : (
                                <XCircle className="h-4.5 w-4.5 text-rose-500" />
                              )}
                              <span className={testResult.run.status === "Success" ? "text-emerald-700" : "text-rose-700"}>
                                Execution {testResult.run.status}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-medium font-mono">
                              {testResult.run.duration_ms ? `${testResult.run.duration_ms}ms` : "--"}
                            </span>
                          </div>

                          <div className="space-y-1 text-[11px] text-slate-600">
                            <div><strong>Workflow:</strong> {selectedFlow.name}</div>
                            <div><strong>Trigger:</strong> {testResult.run.trigger_type}</div>
                            <div><strong>Entity:</strong> {leads.find(l => l.id === testLeadId)?.full_name || "Lead"}</div>
                            <div><strong>Timestamp:</strong> {new Date(testResult.run.started_at).toLocaleString()}</div>
                          </div>

                          {testResult.run.error_message && (
                            <div className="bg-rose-50 border border-rose-100 rounded-lg p-2.5 text-rose-800 text-[10px] font-mono leading-normal">
                              <strong>Error:</strong> {testResult.run.error_message}
                            </div>
                          )}

                          {/* Executed / Skipped Actions list */}
                          <div className="space-y-1.5 pt-2 border-t border-slate-100/50">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              Executed Steps Detail:
                            </span>
                            {testResult.steps && testResult.steps.length > 0 ? (
                              <div className="space-y-1.5">
                                {testResult.steps.map((st: any) => {
                                  const isStepOk = st.status === "Success";
                                  return (
                                    <div key={st.id} className="flex gap-2 items-start text-[11px] leading-normal bg-white/60 p-2 rounded-lg border border-slate-100">
                                      {isStepOk ? (
                                        <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                      ) : (
                                        <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                                      )}
                                      <div className="min-w-0 flex-1">
                                        <span className="font-bold text-slate-700">
                                          Step {st.step_order}: {st.action_type}
                                        </span>
                                        {st.output_summary && (
                                          <p className="text-[10px] text-slate-400 mt-0.5">
                                            {st.output_summary}
                                          </p>
                                        )}
                                        {st.error_message && (
                                          <p className="text-[10px] text-rose-600 font-mono mt-0.5">
                                            {st.error_message}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">No execution steps logged.</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Execution History for Selected Workflow */}
                  <div className="border-t border-slate-100 pt-4 space-y-3">
                    <span className="text-xs font-bold text-slate-500 block">Recent Execution History:</span>
                    {flowRuns.length === 0 ? (
                      <p className="text-xs text-slate-400 italic bg-slate-50/50 p-3 rounded-xl border border-slate-100 text-center">
                        No previous runs registered for this workflow.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                        {flowRuns.slice(0, 5).map((run) => {
                          const isSuccess = run.status === "Success";
                          const isCurrentlySelected = selectedRunIdForSteps === run.id;
                          return (
                            <div
                              key={run.id}
                              onClick={() => handleLoadRunSteps(run.id)}
                              className={`border rounded-xl p-2.5 transition-all cursor-pointer text-xs ${
                                isCurrentlySelected
                                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                                  : "border-slate-100 hover:border-slate-300 bg-slate-50/30"
                              }`}
                            >
                              <div className="flex justify-between items-center">
                                <span className="font-mono text-[10px] text-slate-400">#{run.id.slice(0, 8)}</span>
                                <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                  isSuccess 
                                    ? "bg-emerald-50 text-emerald-700" 
                                    : "bg-rose-50 text-rose-700"
                                }`}>
                                  {run.status}
                                </span>
                              </div>

                              <div className="flex justify-between items-center mt-1.5 text-[10px] text-slate-500">
                                <span>Duration: {run.duration_ms ? `${run.duration_ms}ms` : "--"}</span>
                                <span>{new Date(run.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>

                              {/* Steps checklist within history card if selected */}
                              {isCurrentlySelected && (
                                <div className="mt-3.5 space-y-2 border-t border-slate-200/50 pt-2.5 animate-in fade-in duration-200" onClick={e => e.stopPropagation()}>
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    Steps Log Checklist:
                                  </span>
                                  {loadingSteps ? (
                                    <div className="flex justify-center py-2">
                                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                    </div>
                                  ) : selectedRunSteps.length === 0 ? (
                                    <p className="text-[10px] text-slate-400 italic">No steps found.</p>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {selectedRunSteps.map((step) => {
                                        const ok = step.status === "Success";
                                        return (
                                          <div key={step.id} className="flex gap-2 items-start text-[10.5px] leading-normal bg-white p-2 rounded-lg border border-slate-100">
                                            {ok ? (
                                              <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                            ) : (
                                              <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                                            )}
                                            <div className="min-w-0 flex-1">
                                              <div className="font-semibold text-slate-800">
                                                Step {step.step_order}: {step.action_type}
                                              </div>
                                              {step.output_summary && (
                                                <p className="text-[9.5px] text-slate-500 mt-0.5">{step.output_summary}</p>
                                              )}
                                              {step.error_message && (
                                                <p className="text-[9.5px] text-rose-600 font-mono mt-0.5">{step.error_message}</p>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800">{formMode === "create" ? "Create Automation" : "Edit Automation"}</h3>
                <p className="text-xs text-slate-400 mt-1">Smart workflow rule definition</p>
              </div>
              <button onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold">Close</button>
            </div>

            {formErrors.length > 0 && (
              <div className="mt-4 rounded-xl bg-rose-50 border border-rose-100 p-3 text-xs text-rose-700">
                <ul className="list-disc pl-5">
                  {formErrors.map((error) => <li key={error}>{error}</li>)}
                </ul>
              </div>
            )}

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-bold text-slate-500">Name</span>
                <input value={formState.name} onChange={(e) => setFormState({ ...formState, name: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2 text-sm" />
              </label>

              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-bold text-slate-500">Description</span>
                <textarea value={formState.description} onChange={(e) => setFormState({ ...formState, description: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2 text-sm" rows={3} />
              </label>

              <label className="space-y-2">
                <span className="text-xs font-bold text-slate-500">Trigger</span>
                <select value={formState.trigger_type} onChange={(e) => setFormState({ ...formState, trigger_type: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2 text-sm">
                  {triggerOptions.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>

              <label className="space-y-2">
                <span className="text-xs font-bold text-slate-500">Status</span>
                <select value={formState.status} onChange={(e) => setFormState({ ...formState, status: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2 text-sm">
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                  <option value="Draft">Draft</option>
                  <option value="Error">Error</option>
                </select>
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 mt-2">
                <input type="checkbox" checked={!!formState.requires_approval} onChange={(e) => setFormState({ ...formState, requires_approval: e.target.checked })} /> Requires approval
              </label>
            </div>

            <div className="mt-6 grid md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-slate-800">Conditions</span>
                  <button className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold" onClick={() => {
                    const currentRules = formState.conditions_json?.rules ?? [];
                    setFormState({
                      ...formState,
                      conditions_json: { match: formState.conditions_json?.match ?? "AND", rules: [...currentRules, { field: "lead_score", operator: "equals", value: "" }] }
                    });
                  }}>Add condition</button>
                </div>

                <select value={formState.conditions_json?.match ?? "AND"} onChange={(e) => setFormState({ ...formState, conditions_json: { ...formState.conditions_json, match: e.target.value } })} className="w-full rounded-xl border border-slate-200 p-2 text-sm mb-3">
                  <option value="AND">AND</option>
                  <option value="OR">OR</option>
                </select>

                <div className="space-y-3">
                  {(formState.conditions_json?.rules ?? []).map((rule: any, index: number) => (
                    <div key={index} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <div className="grid grid-cols-1 gap-2">
                        <select value={rule.field} onChange={(e) => {
                          const clone = [...(formState.conditions_json?.rules ?? [])];
                          clone[index] = { ...clone[index], field: e.target.value };
                          setFormState({ ...formState, conditions_json: { ...formState.conditions_json, rules: clone } });
                        }} className="w-full rounded-lg border border-slate-200 p-2 text-xs">
                          <option value="lead_score">lead_score</option>
                          <option value="ai_lead_score">ai_lead_score</option>
                          <option value="ai_customer_intent">ai_customer_intent</option>
                          <option value="ai_priority">ai_priority</option>
                          <option value="status">status</option>
                          <option value="service_required">service_required</option>
                          <option value="budget">budget</option>
                        </select>
                        <select value={rule.operator} onChange={(e) => {
                          const clone = [...(formState.conditions_json?.rules ?? [])];
                          clone[index] = { ...clone[index], operator: e.target.value };
                          setFormState({ ...formState, conditions_json: { ...formState.conditions_json, rules: clone } });
                        }} className="w-full rounded-lg border border-slate-200 p-2 text-xs">
                          <option value="equals">equals</option>
                          <option value="not_equals">not_equals</option>
                          <option value="greater_than">greater_than</option>
                          <option value="less_than">less_than</option>
                          <option value="contains">contains</option>
                          <option value="exists">exists</option>
                        </select>
                        <input value={rule.value ?? ""} onChange={(e) => {
                          const clone = [...(formState.conditions_json?.rules ?? [])];
                          clone[index] = { ...clone[index], value: e.target.value };
                          setFormState({ ...formState, conditions_json: { ...formState.conditions_json, rules: clone } });
                        }} placeholder="Value" className="w-full rounded-lg border border-slate-200 p-2 text-xs" />
                        <button className="text-rose-600 text-xs font-bold text-left" onClick={() => {
                          const clone = [...(formState.conditions_json?.rules ?? [])];
                          clone.splice(index, 1);
                          setFormState({ ...formState, conditions_json: { ...formState.conditions_json, rules: clone } });
                        }}>Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-slate-800">Actions</span>
                  <button className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold" onClick={() => {
                    const existing = formState.actions_json ?? [];
                    setFormState({ ...formState, actions_json: [...existing, { order: existing.length + 1, type: "Log Automation", label: "Log Automation" }] });
                  }}>Add action</button>
                </div>

                <div className="space-y-3">
                  {(formState.actions_json ?? []).map((action: any, index: number) => (
                    <div key={`${action.type}-${index}`} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <div className="grid grid-cols-1 gap-2">
                        <select value={action.type} onChange={(e) => {
                          const clone = [...(formState.actions_json ?? [])];
                          clone[index] = { ...clone[index], type: e.target.value, label: e.target.value };
                          setFormState({ ...formState, actions_json: clone });
                        }} className="w-full rounded-lg border border-slate-200 p-2 text-xs">
                          {actionTypes.map((t) => <option key={t}>{t}</option>)}
                        </select>
                        <input value={action.label ?? ""} onChange={(e) => {
                          const clone = [...(formState.actions_json ?? [])];
                          clone[index] = { ...clone[index], label: e.target.value };
                          setFormState({ ...formState, actions_json: clone });
                        }} placeholder="Action label" className="w-full rounded-lg border border-slate-200 p-2 text-xs" />
                        <div className="flex gap-2">
                          <button onClick={() => {
                            const clone = [...(formState.actions_json ?? [])];
                            const tmp = clone[index];
                            clone[index] = clone[Math.max(index - 1, 0)];
                            clone[Math.max(index - 1, 0)] = tmp;
                            setFormState({ ...formState, actions_json: clone.map((item, i) => ({ ...item, order: i + 1 })) });
                          }} className="text-xs px-2 py-1 border rounded">↑</button>
                          <button onClick={() => {
                            const clone = [...(formState.actions_json ?? [])];
                            const tmp = clone[index];
                            clone[index] = clone[Math.min(index + 1, clone.length - 1)];
                            clone[Math.min(index + 1, clone.length - 1)] = tmp;
                            setFormState({ ...formState, actions_json: clone.map((item, i) => ({ ...item, order: i + 1 })) });
                          }} className="text-xs px-2 py-1 border rounded">↓</button>
                          <button onClick={() => {
                            const clone = [...(formState.actions_json ?? [])];
                            clone.splice(index, 1);
                            setFormState({ ...formState, actions_json: clone.map((item, pos) => ({ ...item, order: pos + 1 })) });
                          }} className="text-rose-600 text-xs font-bold">Remove</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-bold" onClick={saveForm} disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Run Modal */}
      {triggerModalOpen && selectedWorkflow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Play className="h-5 w-5 text-primary shrink-0" /> Manual Workflow Trigger
            </h3>
            <p className="text-xs text-slate-400 mt-1">Execute "{selectedWorkflow.name}" manually against a specific lead dossier.</p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 block">Select Target Lead:</label>
                <select
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                  className="w-full mt-1.5 rounded-xl border border-slate-200 p-2.5 text-sm focus:border-primary focus:outline-none"
                >
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.full_name} ({l.company || "No Company"})
                    </option>
                  ))}
                </select>
              </div>

              {/* Steps Progress Visualizer */}
              <div className="space-y-3 bg-slate-50 border border-slate-100 rounded-xl p-4">
                <span className="text-xs font-bold text-slate-500 block">Execution Timeline:</span>
                {manualRunSteps.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    {step.status === "pending" && (
                      <span className="h-4 w-4 rounded-full border border-slate-300 mt-0.5 shrink-0" />
                    )}
                    {step.status === "running" && (
                      <Loader2 className="h-4 w-4 animate-spin text-primary mt-0.5 shrink-0" />
                    )}
                    {step.status === "success" && (
                      <CheckCircle className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                    )}
                    {step.status === "failed" && (
                      <XCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
                    )}
                    <span className={step.status === "running" ? "font-bold text-slate-800" : "text-slate-600"}>
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>

              {manualRunError && (
                <div className="flex gap-2 rounded-xl bg-rose-50 p-3 text-rose-800 text-xs border border-rose-100">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{manualRunError}</span>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setTriggerModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteManualRun}
                disabled={submitting === "manual"}
                className="flex items-center gap-1.5 rounded-xl bg-primary text-white hover:bg-primary-foreground px-4 py-2 text-xs font-bold shadow-md shadow-primary/20 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting === "manual" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Running...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" /> Trigger Execution
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Webhook Modal */}
      {webhookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Send className="h-5 w-5 text-primary shrink-0" /> Webhook Payload Simulator
            </h3>
            <p className="text-xs text-slate-400 mt-1">Submit a simulated HTTP POST webhook payload to `/api/webhooks/pabbly` to trigger lead intake workflows.</p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-500">Contact Name</label>
                <input
                  type="text"
                  value={webhookPayload.name}
                  onChange={(e) => setWebhookPayload({ ...webhookPayload, name: e.target.value })}
                  className="w-full mt-1 rounded-xl border border-slate-200 p-2 text-xs focus:outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500">Company</label>
                  <input
                    type="text"
                    value={webhookPayload.company}
                    onChange={(e) => setWebhookPayload({ ...webhookPayload, company: e.target.value })}
                    className="w-full mt-1 rounded-xl border border-slate-200 p-2 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500">Email</label>
                  <input
                    type="email"
                    value={webhookPayload.email}
                    onChange={(e) => setWebhookPayload({ ...webhookPayload, email: e.target.value })}
                    className="w-full mt-1 rounded-xl border border-slate-200 p-2 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">Requirements</label>
                <textarea
                  rows={2}
                  value={webhookPayload.requirements}
                  onChange={(e) => setWebhookPayload({ ...webhookPayload, requirements: e.target.value })}
                  className="w-full mt-1 rounded-xl border border-slate-200 p-2 text-xs focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setWebhookModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleEmitWebhook}
                disabled={submitting === "webhook"}
                className="flex items-center gap-1.5 rounded-xl bg-primary text-white hover:bg-primary-foreground px-4 py-2 text-xs font-bold shadow-md shadow-primary/20 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting === "webhook" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Emitting...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" /> Post Webhook
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
