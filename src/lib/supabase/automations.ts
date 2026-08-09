import { createClient as createBrowserClient } from "./client";
import { Automation, AutomationAction, AutomationActionType, AutomationInput, AutomationRun, AutomationStep, AutomationStatus, ConditionGroup, ConditionRule, WebhookEvent } from "@/types/automation";
import { isSupabaseConfigured } from "./leads";

const AUTOMATIONS_STORAGE_KEY = "ai-agency-automations-db";
const RUNS_STORAGE_KEY = "ai-agency-runs-db";
const STEPS_STORAGE_KEY = "ai-agency-steps-db";
const WEBHOOKS_STORAGE_KEY = "ai-agency-webhooks-db";

const VALID_TRIGGER_TYPES = new Set<string>([
  "Lead Created",
  "Lead Analyzed",
  "Proposal Status Changed",
  "Follow-up Due"
]);

const VALID_ACTION_TYPES = new Set<AutomationActionType>([
  "Analyze Lead",
  "Update Lead",
  "Create Follow-up",
  "Create Notification",
  "Generate Proposal",
  "Log Automation"
]);

const VALID_ACTION_STATUSES: AutomationStatus[] = ["Active", "Paused", "Draft", "Error"];

function normalizeConditions(value: unknown): ConditionGroup | null {
  if (!value || typeof value !== "object") {
    return { match: "AND", rules: [] };
  }

  const container = value as Record<string, unknown>;
  const match = container.match === "OR" ? "OR" : "AND";
  const rawRules = Array.isArray(container.rules) ? container.rules : [];

  const rules = rawRules
    .filter((rule): rule is Record<string, unknown> => !!rule && typeof rule === "object")
    .map((rule) => {
      const field = typeof rule.field === "string" ? rule.field.trim() : "";
      const operator = typeof rule.operator === "string" ? rule.operator : "equals";
      const validOperators = new Set<string>([
        "equals",
        "not_equals",
        "greater_than",
        "less_than",
        "contains",
        "exists"
      ]);

      if (!field || !validOperators.has(operator)) {
        return null;
      }

      return {
        field,
        operator: operator as ConditionRule["operator"],
        value: rule.value
      } as ConditionRule;
    })
    .filter((rule): rule is ConditionRule => rule !== null);

  return { match, rules };
}

function normalizeActions(value: unknown): AutomationAction[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((action): action is Record<string, unknown> => !!action && typeof action === "object")
    .map((action) => {
      const order = typeof action.order === "number" ? action.order : 1;
      const type = typeof action.type === "string" ? action.type : "Log Automation";
      if (!VALID_ACTION_TYPES.has(type as AutomationActionType)) {
        return null;
      }

      return {
        order,
        type: type as AutomationActionType,
        label: typeof action.label === "string" ? action.label : undefined,
        config: action.config && typeof action.config === "object" && !Array.isArray(action.config)
          ? action.config as Record<string, unknown>
          : undefined,
      } as AutomationAction;
    })
    .filter((action): action is AutomationAction => action !== null);
}

function validateAutomationInput(input: AutomationInput): void {
  if (!input.name || !String(input.name).trim()) {
    throw new Error("Automation name is required.");
  }

  if (!input.trigger_type || !VALID_TRIGGER_TYPES.has(input.trigger_type)) {
    throw new Error("Invalid or missing trigger_type.");
  }

  if (input.status && !VALID_ACTION_STATUSES.includes(input.status)) {
    throw new Error("Invalid automation status.");
  }

  const normalizedActions = normalizeActions(input.actions_json);
  if (!normalizedActions.length) {
    throw new Error("At least one valid action is required.");
  }

  const normalizedConditions = normalizeConditions(input.conditions_json);
  if (!normalizedConditions || !normalizedConditions.rules) {
    throw new Error("Invalid conditions_json payload.");
  }
}

function deriveAutomationPayload(input: AutomationInput): Omit<Automation, "id" | "created_at" | "updated_at"> {
  validateAutomationInput(input);

  const now = new Date().toISOString();
  const normalizedActions = normalizeActions(input.actions_json);
  const normalizedConditions = normalizeConditions(input.conditions_json);

  return {
    name: String(input.name).trim(),
    description: input.description || "",
    status: input.status || "Active",
    trigger_type: input.trigger_type,
    conditions_json: normalizedConditions,
    actions_json: normalizedActions,
    requires_approval: !!input.requires_approval,
    created_at: now,
    updated_at: now,
  } as unknown as Omit<Automation, "id" | "created_at" | "updated_at">;
}

const DEFAULT_AUTOMATIONS: Automation[] = [
  {
    id: "auto-1",
    name: "New Lead Processing",
    description: "Fires when a new lead is captured. Runs AI analyzer, evaluates score, schedules follow-ups, and triggers system alerts.",
    status: "Active",
    trigger_type: "Lead Created",
    conditions_json: {},
    actions_json: [
      { order: 1, type: "Analyze Lead", label: "Analyze requirements with AI" },
      { order: 2, type: "Update Lead", label: "Store intent, service & quality assessments" },
      { order: 3, type: "Create Follow-up", label: "Schedule priority follow-up call/email" },
      { order: 4, type: "Create Notification", label: "Trigger in-app notification banner" },
      { order: 5, type: "Log Automation", label: "Write execution history logs" }
    ],
    requires_approval: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "auto-2",
    name: "Hot Lead Priority Booster",
    description: "Triggers on AI analysis completion if lead score is Hot. Escalate priority and flag for immediate call followup.",
    status: "Active",
    trigger_type: "Lead Analyzed",
    conditions_json: { match: "AND", rules: [{ field: "lead_score", operator: "equals", value: "Hot" }] },
    actions_json: [
      { order: 1, type: "Update Lead", label: "Escalate dossier priority to High" },
      { order: 2, type: "Create Follow-up", label: "Schedule High-priority call due in 1 day" },
      { order: 3, type: "Create Notification", label: "Send Slack/In-app Hot Lead alert" },
      { order: 4, type: "Log Automation", label: "Save history logs" }
    ],
    requires_approval: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "auto-3",
    name: "Proposal Follow-up Tracker",
    description: "Triggers when a business proposal is marked Sent. Schedule follow-ups and draft reminders.",
    status: "Active",
    trigger_type: "Proposal Status Changed",
    conditions_json: { match: "AND", rules: [{ field: "status", operator: "equals", value: "Sent" }] },
    actions_json: [
      { order: 1, type: "Create Follow-up", label: "Schedule Proposal Follow-up in 3 days" },
      { order: 2, type: "Create Notification", label: "Trigger follow-up reminder alerts" },
      { order: 3, type: "Log Automation", label: "Save logs" }
    ],
    requires_approval: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "auto-4",
    name: "Follow-up Reminder Alerts",
    description: "Triggers when a lead follow-up task reaches its due date. Broadcast notifications to dashboards.",
    status: "Paused",
    trigger_type: "Follow-up Due",
    conditions_json: {},
    actions_json: [
      { order: 1, type: "Create Notification", label: "Trigger follow-up alert notification" },
      { order: 2, type: "Log Automation", label: "Save logs" }
    ],
    requires_approval: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updated_at: new Date().toISOString()
  }
];

const DEFAULT_RUNS: AutomationRun[] = [
  {
    id: "run-1",
    automation_id: "auto-1",
    trigger_type: "Lead Created",
    entity_type: "lead",
    entity_id: "lead-1",
    status: "Success",
    started_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    completed_at: new Date(Date.now() - 1000 * 60 * 60 * 4 + 1200).toISOString(),
    duration_ms: 1200,
    steps_completed: 5,
    steps_failed: 0,
    output_summary: "Automated analysis and follow-up scheduled for Sarah Connor.",
    retry_count: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString()
  },
  {
    id: "run-2",
    automation_id: "auto-2",
    trigger_type: "Lead Analyzed",
    entity_type: "lead",
    entity_id: "lead-2",
    status: "Success",
    started_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    completed_at: new Date(Date.now() - 1000 * 60 * 60 * 8 + 800).toISOString(),
    duration_ms: 800,
    steps_completed: 4,
    steps_failed: 0,
    output_summary: "Hot Lead priority booster run completed successfully for Bruce Wayne.",
    retry_count: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString()
  }
];

const DEFAULT_STEPS: AutomationStep[] = [
  { id: "step-1-1", run_id: "run-1", step_order: 1, action_type: "Analyze Lead", status: "Success", started_at: new Date().toISOString(), completed_at: new Date().toISOString(), input_summary: "Sarah Connor lead details", output_summary: "AI score: HOT", retry_count: 0, created_at: new Date().toISOString() },
  { id: "step-1-2", run_id: "run-1", step_order: 2, action_type: "Update Lead", status: "Success", started_at: new Date().toISOString(), completed_at: new Date().toISOString(), input_summary: "Score changes", output_summary: "Dossier values saved", retry_count: 0, created_at: new Date().toISOString() },
  { id: "step-1-3", run_id: "run-1", step_order: 3, action_type: "Create Follow-up", status: "Success", started_at: new Date().toISOString(), completed_at: new Date().toISOString(), input_summary: "Schedule call", output_summary: "Call scheduled for 2026-07-31", retry_count: 0, created_at: new Date().toISOString() },
  { id: "step-1-4", run_id: "run-1", step_order: 4, action_type: "Create Notification", status: "Success", started_at: new Date().toISOString(), completed_at: new Date().toISOString(), input_summary: "Push notification alert", output_summary: "Notification dispatched", retry_count: 0, created_at: new Date().toISOString() },
  { id: "step-1-5", run_id: "run-1", step_order: 5, action_type: "Log Automation", status: "Success", started_at: new Date().toISOString(), completed_at: new Date().toISOString(), input_summary: "Log write", output_summary: "Saved successfully", retry_count: 0, created_at: new Date().toISOString() }
];

// Helper functions for loading data locally
const getLocalAutomations = (): Automation[] => {
  if (typeof window === "undefined") return DEFAULT_AUTOMATIONS;
  const stored = localStorage.getItem(AUTOMATIONS_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(AUTOMATIONS_STORAGE_KEY, JSON.stringify(DEFAULT_AUTOMATIONS));
    return DEFAULT_AUTOMATIONS;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return DEFAULT_AUTOMATIONS;
  }
};

const saveLocalAutomations = (list: Automation[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(AUTOMATIONS_STORAGE_KEY, JSON.stringify(list));
  }
};

export const getLocalRuns = (): AutomationRun[] => {
  if (typeof window === "undefined") return DEFAULT_RUNS;
  const stored = localStorage.getItem(RUNS_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(RUNS_STORAGE_KEY, JSON.stringify(DEFAULT_RUNS));
    return DEFAULT_RUNS;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return DEFAULT_RUNS;
  }
};

export const saveLocalRuns = (runs: AutomationRun[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(RUNS_STORAGE_KEY, JSON.stringify(runs));
  }
};

export const getLocalSteps = (): AutomationStep[] => {
  if (typeof window === "undefined") return DEFAULT_STEPS;
  const stored = localStorage.getItem(STEPS_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STEPS_STORAGE_KEY, JSON.stringify(DEFAULT_STEPS));
    return DEFAULT_STEPS;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return DEFAULT_STEPS;
  }
};

export const saveLocalSteps = (steps: AutomationStep[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(STEPS_STORAGE_KEY, JSON.stringify(steps));
  }
};

const getLocalWebhooks = (): WebhookEvent[] => {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(WEBHOOKS_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
};

const saveLocalWebhooks = (events: WebhookEvent[]) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(WEBHOOKS_STORAGE_KEY, JSON.stringify(events));
  }
};

// CRM helpers
export async function getAutomations(): Promise<Automation[]> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase.from("automations").select("*").order("name", { ascending: true });
    if (error) throw error;
    return data || [];
  } else {
    const autos = getLocalAutomations();
    const runs = getLocalRuns();

    // Populate dynamic stats in demo mode
    return autos.map(a => {
      const runList = runs.filter(r => r.automation_id === a.id);
      const successful = runList.filter(r => r.status === "Success").length;
      const failed = runList.filter(r => r.status === "Failed").length;
      const lastRun = runList.length > 0 ? runList[0].started_at : null;

      return {
        ...a,
        successful_runs: successful,
        failed_runs: failed,
        last_run_at: lastRun,
      };
    });
  }
}

export async function createAutomation(input: AutomationInput): Promise<Automation> {
  const payload = deriveAutomationPayload(input);

  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("automations")
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const autos = getLocalAutomations();
    const now = new Date().toISOString();
    const newAutomation: Automation = {
      ...(payload as Automation),
      id: `auto-${Date.now()}-${Math.round(Math.random() * 9999)}`,
      created_at: now,
      updated_at: now,
    };

    autos.unshift(newAutomation);
    saveLocalAutomations(autos);
    return newAutomation;
  }
}

export async function updateAutomation(id: string, input: Partial<AutomationInput>): Promise<Automation> {
  if (!id) throw new Error("Automation id is required.");

  const payload = deriveAutomationPayload({
    ...(input as AutomationInput),
    name: input.name || "",
    trigger_type: input.trigger_type || "Lead Created",
    actions_json: input.actions_json || []
  } as AutomationInput);

  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("automations")
      .update({
        name: payload.name,
        description: payload.description,
        status: payload.status,
        trigger_type: payload.trigger_type,
        conditions_json: payload.conditions_json,
        actions_json: payload.actions_json,
        requires_approval: payload.requires_approval,
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const autos = getLocalAutomations();
    const index = autos.findIndex((a) => a.id === id);
    if (index === -1) throw new Error("Automation not found");

    const existing = autos[index];
    autos[index] = {
      ...existing,
      ...payload,
      id,
      updated_at: new Date().toISOString(),
      created_at: existing.created_at || new Date().toISOString(),
    };

    saveLocalAutomations(autos);
    return autos[index];
  }
}

export async function deleteAutomation(id: string): Promise<void> {
  if (!id) throw new Error("Automation id is required.");

  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { error } = await supabase.from("automations").delete().eq("id", id);
    if (error) throw error;
  } else {
    const autos = getLocalAutomations();
    const next = autos.filter((a) => a.id !== id);
    saveLocalAutomations(next);
  }
}

export async function cloneAutomation(id: string): Promise<Automation> {
  const list = await getAutomations();
  const source = list.find((a) => a.id === id);
  if (!source) throw new Error("Automation not found");

  const copyName = `${source.name} (Copy)`;
  return createAutomation({
    name: copyName,
    description: source.description,
    status: "Paused",
    trigger_type: source.trigger_type,
    conditions_json: source.conditions_json,
    actions_json: source.actions_json,
    requires_approval: source.requires_approval
  });
}

export async function updateAutomationStatus(id: string, status: Automation["status"]): Promise<Automation> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase.from("automations").update({ status }).eq("id", id).select().single();
    if (error) throw error;
    return data;
  } else {
    const autos = getLocalAutomations();
    const index = autos.findIndex(a => a.id === id);
    if (index === -1) throw new Error("Automation not found");
    autos[index].status = status;
    autos[index].updated_at = new Date().toISOString();
    saveLocalAutomations(autos);
    return autos[index];
  }
}

export async function getAutomationRuns(): Promise<AutomationRun[]> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("automation_runs")
      .select(`
        *,
        automations:automation_id (
          name
        )
      `)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map((r: any) => ({
      ...r,
      automation_name: r.automations?.name,
    }));
  } else {
    const runs = getLocalRuns();
    const autos = getLocalAutomations();
    return runs.map(r => {
      const auto = autos.find(a => a.id === r.automation_id);
      return {
        ...r,
        automation_name: auto?.name || "Unknown Workflow",
      };
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
}

export async function getAutomationSteps(runId: string): Promise<AutomationStep[]> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase.from("automation_steps").select("*").eq("run_id", runId).order("step_order", { ascending: true });
    if (error) throw error;
    return data || [];
  } else {
    return getLocalSteps().filter(s => s.run_id === runId).sort((a, b) => a.step_order - b.step_order);
  }
}

export async function createWebhookEvent(input: Omit<WebhookEvent, "id" | "created_at">): Promise<WebhookEvent> {
  const newEvent: WebhookEvent = {
    ...input,
    id: `event-${Date.now()}`,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase.from("webhook_events").insert([newEvent]).select().single();
    if (error) throw error;
    return data;
  } else {
    const events = getLocalWebhooks();
    events.push(newEvent);
    saveLocalWebhooks(events);
    return newEvent;
  }
}

export async function getWebhookEventByExternalId(externalId: string): Promise<WebhookEvent | null> {
  if (isSupabaseConfigured()) {
    const supabase = createBrowserClient();
    const { data, error } = await supabase.from("webhook_events").select("*").eq("external_event_id", externalId).single();
    if (error && error.code !== "PGRST116") throw error; // PGRST116 is single row empty result code
    return data || null;
  } else {
    const events = getLocalWebhooks();
    return events.find(e => e.external_event_id === externalId) || null;
  }
}
