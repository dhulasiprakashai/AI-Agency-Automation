"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getAutomationRuns, getAutomationSteps } from "@/lib/supabase/automations";
import { AutomationRun, AutomationStep } from "@/types/automation";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Loader2,
  Calendar,
  Clock,
  Zap,
  Info,
  ChevronRight
} from "lucide-react";

export default function AutomationLogsPage() {
  const router = useRouter();
  const [runs, setRuns] = useState<AutomationRun[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selected Run Detail Modal state
  const [selectedRun, setSelectedRun] = useState<AutomationRun | null>(null);
  const [runSteps, setRunSteps] = useState<AutomationStep[]>([]);
  const [loadingSteps, setLoadingSteps] = useState(false);

  useEffect(() => {
    loadRuns();
  }, []);

  const loadRuns = async () => {
    try {
      setLoading(true);
      const data = await getAutomationRuns();
      setRuns(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRunDetails = async (run: AutomationRun) => {
    setSelectedRun(run);
    setRunSteps([]);
    try {
      setLoadingSteps(true);
      const steps = await getAutomationSteps(run.id);
      setRunSteps(steps);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSteps(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Panel */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push("/dashboard/automations")}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Operations Log</h2>
          <p className="text-sm text-slate-500">Audit-friendly history log of all workflow actions and runs.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : runs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Info className="h-8 w-8 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700 mt-3">No runs registered yet</h3>
          <p className="text-xs text-slate-400 mt-1">Triggers will register automation runs here once active workflows execute.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-6">Run ID</th>
                  <th className="py-3 px-4">Workflow Name</th>
                  <th className="py-3 px-4">Trigger</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4 text-center">Steps (OK/Fail)</th>
                  <th className="py-3 px-6 text-right">Started At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {runs.map((run) => {
                  const isSuccess = run.status === "Success";
                  return (
                    <tr
                      key={run.id}
                      onClick={() => handleOpenRunDetails(run)}
                      className="hover:bg-slate-50/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-6 font-mono text-slate-500">#{run.id.slice(4, 10)}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{run.automation_name}</td>
                      <td className="py-3.5 px-4 flex items-center gap-1.5 mt-1.5 font-medium text-slate-600">
                        <Zap className="h-3 w-3 text-primary shrink-0" /> {run.trigger_type}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                          isSuccess 
                            ? "bg-emerald-50 text-emerald-700" 
                            : "bg-rose-50 text-rose-700"
                        }`}>
                          {isSuccess ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {run.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-800">
                        {run.duration_ms ? `${run.duration_ms}ms` : "--"}
                      </td>
                      <td className="py-3.5 px-4 text-center font-medium">
                        <span className="text-emerald-600 font-bold">{run.steps_completed}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="text-rose-600 font-bold">{run.steps_failed}</span>
                      </td>
                      <td className="py-3.5 px-6 text-right text-slate-400 font-medium">
                        {new Date(run.started_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Log Details Modal */}
      {selectedRun && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-800">Run execution detail</h3>
                <p className="text-[10px] font-medium text-slate-400 font-mono mt-0.5">ID: {selectedRun.id}</p>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                selectedRun.status === "Success" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
              }`}>
                {selectedRun.status}
              </span>
            </div>

            <div className="mt-4 space-y-4 max-h-[300px] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 border border-slate-100 rounded-xl p-3.5">
                <div>
                  <span className="font-semibold text-slate-400 block">Workflow Name:</span>
                  <span className="font-bold text-slate-700 block mt-0.5">{selectedRun.automation_name}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 block">Trigger:</span>
                  <span className="font-bold text-slate-700 block mt-0.5">{selectedRun.trigger_type}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 block">Execution Target:</span>
                  <span className="font-mono text-slate-500 block mt-0.5">{selectedRun.entity_type} ({selectedRun.entity_id.slice(0, 8)})</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 block">Run time:</span>
                  <span className="font-bold text-slate-700 block mt-0.5">
                    {new Date(selectedRun.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Steps Checklists */}
              <div className="space-y-3.5">
                <span className="text-xs font-bold text-slate-500 block">Steps Details:</span>
                {loadingSteps ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  </div>
                ) : runSteps.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No steps logged for this run.</p>
                ) : (
                  runSteps.map((step) => {
                    const ok = step.status === "Success";
                    return (
                      <div key={step.id} className="border border-slate-100 rounded-xl p-3 bg-slate-50/30 flex gap-3 items-start">
                        {ok ? (
                          <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0 text-xs">
                          <div className="flex items-center justify-between font-semibold">
                            <span className="text-slate-800">
                              Step {step.step_order}: {step.action_type}
                            </span>
                            <span className={ok ? "text-emerald-700" : "text-rose-700"}>
                              {step.status}
                            </span>
                          </div>
                          
                          {step.output_summary && (
                            <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                              <strong>Output:</strong> {step.output_summary}
                            </p>
                          )}
                          
                          {step.error_message && (
                            <div className="mt-2 bg-rose-50/50 border border-rose-100 rounded-lg p-2 text-rose-800 text-[10px] leading-normal font-mono">
                              <strong>Error:</strong> {step.error_message}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-3">
              <button
                onClick={() => setSelectedRun(null)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
              >
                Close Logs
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
