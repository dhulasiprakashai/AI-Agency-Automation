"use client";

import React, { useState, useEffect } from "react";
import { getFollowups, updateFollowup, deleteFollowup } from "@/lib/supabase/followups";
import { Followup } from "@/types/followup";
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Trash2,
  Edit2,
  ExternalLink,
  Loader2,
  Mail,
  Phone,
  MessageSquare,
  Users,
  AlertCircle
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function FollowupsPage() {
  const router = useRouter();
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"All" | "Pending" | "Completed" | "Overdue" | "High">("All");

  // Reschedule state
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [selectedFollowup, setSelectedFollowup] = useState<Followup | null>(null);
  const [newDueDate, setNewDueDate] = useState("");
  const [newNotes, setNewNotes] = useState("");

  useEffect(() => {
    loadFollowups();
  }, []);

  const loadFollowups = async () => {
    try {
      setLoading(true);
      const data = await getFollowups();
      setFollowups(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkComplete = async (id: string) => {
    try {
      await updateFollowup(id, { status: "Completed" });
      await loadFollowups();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this follow-up reminder?")) return;
    try {
      await deleteFollowup(id);
      await loadFollowups();
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenReschedule = (f: Followup) => {
    setSelectedFollowup(f);
    // Format existing date to yyyy-MM-ddThh:mm
    const date = new Date(f.due_date);
    const tzoffset = date.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(date.getTime() - tzoffset)).toISOString().slice(0, 16);
    setNewDueDate(localISOTime);
    setNewNotes(f.notes || "");
    setRescheduleModalOpen(true);
  };

  const handleSaveReschedule = async () => {
    if (!selectedFollowup || !newDueDate) return;
    try {
      await updateFollowup(selectedFollowup.id, {
        due_date: new Date(newDueDate).toISOString(),
        notes: newNotes,
        status: "Pending" // Reset to pending upon reschedule
      });
      setRescheduleModalOpen(false);
      await loadFollowups();
    } catch (e) {
      console.error(e);
    }
  };

  // Filter calculations
  const filteredFollowups = followups.filter((f) => {
    if (filter === "All") return true;
    if (filter === "Pending") return f.status === "Pending";
    if (filter === "Completed") return f.status === "Completed";
    if (filter === "Overdue") return f.status === "Overdue";
    if (filter === "High") return f.priority === "High";
    return true;
  });

  // Dynamic statistics
  const overdueCount = followups.filter(f => f.status === "Overdue" || (f.status === "Pending" && new Date(f.due_date).getTime() < Date.now())).length;
  const dueTodayCount = followups.filter(f => {
    const today = new Date().toDateString();
    const due = new Date(f.due_date).toDateString();
    return f.status === "Pending" && today === due;
  }).length;
  const pendingCount = followups.filter(f => f.status === "Pending" || f.status === "Overdue").length;
  const completedCount = followups.filter(f => f.status === "Completed").length;

  const getTypeIcon = (type: Followup["type"]) => {
    switch (type) {
      case "Email":
        return <Mail className="h-4 w-4 text-blue-500" />;
      case "Call":
        return <Phone className="h-4 w-4 text-emerald-500" />;
      case "WhatsApp":
        return <MessageSquare className="h-4 w-4 text-emerald-600" />;
      default:
        return <Calendar className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Panel */}
      <div>
        <h2 className="text-xl font-bold text-slate-800">Tasks & Follow-ups</h2>
        <p className="text-sm text-slate-500">Monitor client outreach tasks, reminders, and escalation logs.</p>
      </div>

      {/* Counters Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-red-50 rounded-xl text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overdue</h3>
            <p className="text-2xl font-extrabold text-red-600 mt-0.5">{overdueCount}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Due Today</h3>
            <p className="text-2xl font-extrabold text-amber-600 mt-0.5">{dueTodayCount}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Pending</h3>
            <p className="text-2xl font-extrabold text-blue-600 mt-0.5">{pendingCount}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Completed</h3>
            <p className="text-2xl font-extrabold text-emerald-600 mt-0.5">{completedCount}</p>
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
        {(["All", "Pending", "Completed", "Overdue", "High"] as const).map((btn) => (
          <button
            key={btn}
            onClick={() => setFilter(btn)}
            className={`rounded-xl px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              filter === btn
                ? "bg-primary text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {btn === "High" ? "High Priority" : btn}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredFollowups.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Clock className="h-8 w-8 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700 mt-3">No follow-ups found</h3>
          <p className="text-xs text-slate-400 mt-1">There are no follow-ups matching the selected filter criteria.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredFollowups.map((f) => {
            const isCompleted = f.status === "Completed";
            const isOverdue = f.status === "Overdue";
            
            return (
              <div
                key={f.id}
                className={`bg-white border rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row justify-between gap-4 transition-all ${
                  isCompleted ? "opacity-60 border-slate-100" : isOverdue ? "border-rose-200 bg-rose-50/10" : "border-slate-200"
                }`}
              >
                {/* Outreaching Content */}
                <div className="flex items-start gap-4 flex-1">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 mt-1 shrink-0">
                    {getTypeIcon(f.type)}
                  </div>
                  
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-extrabold text-slate-900">{f.client_name || "Unknown Client"}</h4>
                      {f.company_name && (
                        <span className="text-xs text-slate-400 font-semibold">@{f.company_name}</span>
                      )}

                      <span className={`inline-flex rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        f.priority === "High" 
                          ? "bg-rose-50 text-rose-700" 
                          : f.priority === "Medium"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {f.priority}
                      </span>
                    </div>

                    <span className="text-xs text-slate-400 block">
                      Type: <strong>{f.type}</strong> | Due Date: <strong>{new Date(f.due_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</strong>
                    </span>

                    {f.notes && (
                      <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-2.5 mt-2 max-w-2xl leading-normal">
                        {f.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions Panel */}
                <div className="flex sm:flex-col justify-end items-end gap-2.5 shrink-0 self-center">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isCompleted 
                        ? "bg-emerald-50 text-emerald-700" 
                        : isOverdue 
                        ? "bg-rose-50 text-rose-700"
                        : "bg-blue-50 text-blue-700"
                    }`}>
                      {isCompleted ? "Completed" : isOverdue ? "Overdue" : "Pending"}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    {!isCompleted && (
                      <>
                        <button
                          onClick={() => handleMarkComplete(f.id)}
                          className="rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 p-2 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                          title="Mark Complete"
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenReschedule(f)}
                          className="rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 p-2 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                          title="Reschedule"
                        >
                          <Clock className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => router.push(`/dashboard/leads`)}
                      className="rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 p-2 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                      title="View Lead Details"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>

                    <button
                      onClick={() => handleDelete(f.id)}
                      className="rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 p-2 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleModalOpen && selectedFollowup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary shrink-0" /> Reschedule Task Reminder
            </h3>
            <p className="text-xs text-slate-400 mt-1">Change execution deadline times or add update logs.</p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 block">Due Date & Time:</label>
                <input
                  type="datetime-local"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full mt-1.5 rounded-xl border border-slate-200 p-2.5 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block">Outreach Notes / Tasks:</label>
                <textarea
                  rows={3}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Details of call schedule or email copies..."
                  className="w-full mt-1.5 rounded-xl border border-slate-200 p-2.5 text-sm focus:border-primary focus:outline-none placeholder-slate-400"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setRescheduleModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveReschedule}
                className="rounded-xl bg-primary text-white hover:bg-primary-foreground px-4 py-2 text-xs font-bold shadow-md shadow-primary/20 transition-colors cursor-pointer"
              >
                Save Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
