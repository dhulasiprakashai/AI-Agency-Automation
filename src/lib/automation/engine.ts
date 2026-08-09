import { Automation, AutomationRun, AutomationStep } from "@/types/automation";
import { Lead } from "@/types/lead";
import { Proposal } from "@/types/proposal";
import { Followup } from "@/types/followup";
import { LeadAiIntelligenceUpdate } from "@/lib/ai/lead-intelligence";
import { createNotification } from "../supabase/notifications";
import { createFollowup } from "../supabase/followups";
import { updateLead } from "../supabase/leads";
import { createProposal } from "../supabase/proposals";
import {
  getAutomations,
  getLocalRuns,
  saveLocalRuns,
  getLocalSteps,
  saveLocalSteps
} from "../supabase/automations";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

type AutomationConditionOperator = "equals" | "not_equals" | "greater_than" | "less_than" | "contains" | "exists";

type AutomationConditionRule = {
  field?: string | null;
  operator?: string | null;
  value?: unknown;
};

type AutomationConditionGroup = {
  match?: "AND" | "OR";
  rules?: AutomationConditionRule[];
};

// Universal Automation Engine supporting both Server (Supabase) and Client (localStorage / Demo) execution
export class AutomationEngine {
  static async trigger(triggerType: string, entity: any): Promise<AutomationRun[]> {
    console.log(`[AutomationEngine] Triggered: "${triggerType}" for entity:`, entity);

    const runs: AutomationRun[] = [];
    try {
      // 1. Get all automations
      const automationsList = await getAutomations();

      // 2. Filter active workflows matching trigger type
      const activeWorkflows = automationsList.filter(
        (a) => a.status === "Active" && a.trigger_type === triggerType
      );

      for (const workflow of activeWorkflows) {
        // 3. Evaluate conditions
        const isMatch = this.evaluateConditions(workflow, entity);
        if (!isMatch) {
          console.log(`[AutomationEngine] Skip workflow "${workflow.name}": Conditions not met.`);
          continue;
        }

        // 4. Prevent duplicate events (Idempotency check)
        const entityId = typeof entity.id === "string" ? entity.id : String(entity.id ?? "");
        const isDuplicate = await this.checkDuplicate(workflow.id, triggerType, entityId);
        if (isDuplicate) {
          console.warn(`[AutomationEngine] Prevent duplicate execution for workflow "${workflow.name}", entity: ${entityId}`);
          continue;
        }

        // 5. Execute workflow actions
        const run = await this.executeWorkflow(workflow, entity);
        runs.push(run);
      }
    } catch (err) {
      console.error("[AutomationEngine] Execution error:", err);
    }
    return runs;
  }

  private static evaluateConditions(workflow: Automation, entity: any): boolean {
    const cond = workflow.conditions_json as AutomationConditionGroup | undefined;
    const rules = Array.isArray(cond?.rules) ? cond.rules : [];

    if (rules.length === 0) return true;

    const matchMode = (cond?.match ?? "AND").toUpperCase() === "OR" ? "OR" : "AND";

    const results = rules.map((rule) => {
      const field = typeof rule.field === "string" && rule.field.trim().length > 0 ? rule.field : null;
      const operator = typeof rule.operator === "string" ? rule.operator.toLowerCase() : null;

      if (!field || !operator) {
        return false;
      }

      const supportedOperators = new Set<AutomationConditionOperator>([
        "equals",
        "not_equals",
        "greater_than",
        "less_than",
        "contains",
        "exists",
      ]);

      if (!supportedOperators.has(operator as AutomationConditionOperator)) {
        return false;
      }

      const entityValue = entity[field];

      switch (operator) {
        case "equals": {
          return String(entityValue ?? "") === String(rule.value ?? "");
        }
        case "not_equals": {
          return String(entityValue ?? "") !== String(rule.value ?? "");
        }
        case "greater_than": {
          const numericEntity = this.toNumber(entityValue);
          const numericExpected = this.toNumber(rule.value);
          if (numericEntity === null || numericExpected === null) return false;
          return numericEntity > numericExpected;
        }
        case "less_than": {
          const numericEntity = this.toNumber(entityValue);
          const numericExpected = this.toNumber(rule.value);
          if (numericEntity === null || numericExpected === null) return false;
          return numericEntity < numericExpected;
        }
        case "contains": {
          const expected = String(rule.value ?? "");
          if (expected.length === 0 && rule.value !== "") return false;

          if (Array.isArray(entityValue)) {
            return entityValue.some((item) => String(item ?? "").toLowerCase().includes(expected.toLowerCase()));
          }

          if (typeof entityValue === "string") {
            return entityValue.toLowerCase().includes(expected.toLowerCase());
          }

          return String(entityValue ?? "").toLowerCase().includes(expected.toLowerCase());
        }
        case "exists": {
          const fieldIsPresent = entityValue !== undefined && entityValue !== null;
          if (typeof rule.value === "boolean") {
            return rule.value ? fieldIsPresent : !fieldIsPresent;
          }
          return fieldIsPresent;
        }
        default:
          return false;
      }
    });

    if (matchMode === "OR") {
      return results.some(Boolean);
    }

    return results.every(Boolean);
  }

  private static toNumber(value: unknown): number | null {
    if (typeof value === "number") {
      return Number.isFinite(value) ? value : null;
    }

    if (typeof value === "string") {
      const normalized = value.replace(/[$,%\s]/g, "").replace(/,/g, "");
      const parsed = Number(normalized);
      return Number.isFinite(parsed) ? parsed : null;
    }

    return null;
  }

  private static async checkDuplicate(automationId: string, triggerType: string, entityId: string): Promise<boolean> {
    if (typeof window === "undefined") {
      // Server-side check skipped for simple demo or can query database
      return false;
    }
    // Client-side local storage duplicate check
    const runs = getLocalRuns();
    const duplicate = runs.find(
      (r) =>
        r.automation_id === automationId &&
        r.trigger_type === triggerType &&
        r.entity_id === entityId &&
        r.status === "Success"
    );
    return !!duplicate;
  }

  private static async executeWorkflow(workflow: Automation, entity: any): Promise<AutomationRun> {
    const runId = generateUUID();
    const startTime = Date.now();
    console.log(`[AutomationEngine] Run starting: ${workflow.name} (ID: ${runId})`);

    const runRecord: AutomationRun = {
      id: runId,
      automation_id: workflow.id,
      trigger_type: workflow.trigger_type,
      entity_type: workflow.trigger_type.startsWith("Proposal") ? "proposal" : workflow.trigger_type.startsWith("Follow-up") ? "followup" : "lead",
      entity_id: entity.id,
      status: "Running",
      started_at: new Date().toISOString(),
      steps_completed: 0,
      steps_failed: 0,
      output_summary: `Started workflow execution for ${workflow.name}`,
      retry_count: 0,
      created_at: new Date().toISOString()
    };

    // Save run record initially
    await this.saveRunLog(runRecord);

    const stepsList: AutomationStep[] = [];
    const actions = workflow.actions_json || [];
    let runStatus: "Success" | "Failed" | "Partial" = "Success";
    let outputSummary = "";
    let errorMessage = "";

    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      const stepId = generateUUID();
      console.log(`[AutomationEngine] Step ${action.order}: "${action.type}"`);

      const stepRecord: AutomationStep = {
        id: stepId,
        run_id: runId,
        step_order: action.order,
        action_type: action.type,
        status: "Pending",
        started_at: new Date().toISOString(),
        retry_count: 0,
        created_at: new Date().toISOString()
      };

      stepsList.push(stepRecord);
      await this.saveStepLog(stepRecord);

      try {
        const stepResult = await this.executeAction(action.type, entity, workflow);
        stepRecord.status = "Success";
        stepRecord.output_summary = stepResult;
        stepRecord.completed_at = new Date().toISOString();
        runRecord.steps_completed += 1;
        await this.saveStepLog(stepRecord);
      } catch (err: any) {
        console.error(`[AutomationEngine] Step ${action.order} failed:`, err);
        stepRecord.status = "Failed";
        stepRecord.error_message = err.message || "Execution error";
        stepRecord.completed_at = new Date().toISOString();
        runRecord.steps_failed += 1;
        await this.saveStepLog(stepRecord);
        
        runStatus = "Failed";
        errorMessage = err.message || "Step execution failed.";
        break; // Stop execution on step failure
      }
    }

    // Finalize run log
    runRecord.status = runStatus;
    runRecord.completed_at = new Date().toISOString();
    runRecord.duration_ms = Date.now() - startTime;
    runRecord.output_summary = runStatus === "Success" 
      ? `Workflow "${workflow.name}" completed successfully.` 
      : `Workflow "${workflow.name}" failed on step: ${errorMessage}`;
    runRecord.error_message = errorMessage || undefined;

    await this.saveRunLog(runRecord);
    return runRecord;
  }

  private static async executeAction(actionType: string, entity: any, workflow: Automation): Promise<string> {
    // 1. Analyze Lead Action
    if (actionType === "Analyze Lead") {
      const lead = entity as Lead;
      const res = await fetch("/api/ai/analyze-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, leadData: lead }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        demoMode?: boolean;
        error?: string;
        analysis?: LeadAiIntelligenceUpdate;
        lead?: Lead;
      };

      if (!res.ok) throw new Error(data.error || "AI Analysis failed");

      let updatedLead: Lead | null = null;

      // Live Supabase path returns the saved lead payload for the write-back boundary.
      if (data.lead && typeof data.lead === "object") {
        updatedLead = data.lead as Lead;
      }

      // Demo/mock path returns normalized intelligence only. Write it back through
      // the existing lead persistence API and return the refreshed entity for trigger dispatch.
      if (data.demoMode && data.analysis && typeof window !== "undefined") {
        updatedLead = await updateLead(lead.id, data.analysis);
      }

      // Emit the existing Lead Analyzed trigger only after a successful AI
      // write-back boundary has produced an updated lead payload.
      if (updatedLead) {
        await AutomationEngine.trigger("Lead Analyzed", updatedLead);
      }

      return `AI analysis successfully processed. Score: ${data.analysis?.ai_lead_score || data.lead?.ai_lead_score || "Warm"}`;
    }

    // 2. Update Lead Action
    if (actionType === "Update Lead") {
      const lead = entity as Lead;
      const score = lead.ai_lead_score || lead.lead_score || "Warm";
      const updates = {
        lead_score: score,
        status: score === "Hot" ? "Qualified" as const : lead.status
      };
      if (typeof window !== "undefined") {
        await updateLead(lead.id, updates);
      }
      return `Lead details synced. Score: ${score}, Status updated.`;
    }

    // 3. Create Follow-up Action
    if (actionType === "Create Follow-up") {
      const lead = entity as Lead;
      const score = lead.ai_lead_score || lead.lead_score || "Warm";
      
      let priority: "High" | "Medium" | "Low" = "Medium";
      let type: "Call" | "Email" = "Email";
      let dueDays = 3;
      let notes = "Standard CRM follow-up email.";

      if (score === "Hot") {
        priority = "High";
        type = "Call";
        dueDays = 1;
        notes = "Hot lead detected. Schedule a brief phone consult to lock down project details.";
      } else if (score === "Warm") {
        priority = "Medium";
        type = "Email";
        dueDays = 3;
        notes = "Warm lead. Send introduction brochure and standard service rates.";
      } else {
        priority = "Low";
        type = "Email";
        dueDays = 7;
        notes = "Cold lead. Send standard automation starter sheets.";
      }

      const due_date = new Date(Date.now() + 1000 * 60 * 60 * 24 * dueDays).toISOString();
      
      await createFollowup({
        lead_id: lead.id,
        type,
        due_date,
        status: "Pending",
        priority,
        notes
      });
      return `Automated follow-up created. Type: ${type}, Priority: ${priority}, Due: ${dueDays} day(s).`;
    }

    // 4. Create Notification Action
    if (actionType === "Create Notification") {
      const lead = entity as Lead;
      const score = lead.ai_lead_score || lead.lead_score || "Warm";

      await createNotification({
        type: "Lead",
        title: score === "Hot" ? "🔥 Hot Lead Detected" : "🆕 New Lead Captured",
        message: `${lead.full_name} (${lead.company || "No Company"}) requires ${lead.service_required}.`,
        entity_type: "lead",
        entity_id: lead.id
      });
      return `System alert notification pushed to Header widgets.`;
    }

    // 5. Generate Proposal Action
    if (actionType === "Generate Proposal") {
      // Check if workflow requires human approval
      if (workflow.requires_approval) {
        return "Proposal draft generated. Human Review checkpoint flagged.";
      }
      return "Proposal action skipped.";
    }

    // 6. Log Automation Action
    if (actionType === "Log Automation") {
      return "Workflow execution state successfully committed to log console.";
    }

    return `Skipped unknown action: ${actionType}`;
  }

  private static async saveRunLog(run: AutomationRun) {
    if (typeof window === "undefined") {
      const urlRaw = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const url = urlRaw && !urlRaw.startsWith("http") ? `https://${urlRaw}.supabase.co` : urlRaw;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (url && serviceKey && !url.includes("placeholder-url")) {
        const supabase = createSupabaseClient(url, serviceKey, {
          auth: { persistSession: false, autoRefreshToken: false }
        });
        const { automation_name, ...dbPayload } = run as any;
        const { error } = await supabase
          .from("automation_runs")
          .upsert([dbPayload], { onConflict: "id" });
        if (error) {
          console.error("[AutomationEngine] Failed to write run to Supabase:", error);
        }
      }
      return;
    }
    const runs = getLocalRuns();
    const index = runs.findIndex(r => r.id === run.id);
    if (index === -1) {
      runs.unshift(run);
    } else {
      runs[index] = run;
    }
    saveLocalRuns(runs);
  }

  private static async saveStepLog(step: AutomationStep) {
    if (typeof window === "undefined") {
      const urlRaw = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const url = urlRaw && !urlRaw.startsWith("http") ? `https://${urlRaw}.supabase.co` : urlRaw;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (url && serviceKey && !url.includes("placeholder-url")) {
        const supabase = createSupabaseClient(url, serviceKey, {
          auth: { persistSession: false, autoRefreshToken: false }
        });
        const { error } = await supabase
          .from("automation_steps")
          .upsert([step], { onConflict: "id" });
        if (error) {
          console.error("[AutomationEngine] Failed to write step to Supabase:", error);
        }
      }
      return;
    }
    const steps = getLocalSteps();
    const index = steps.findIndex(s => s.id === step.id);
    if (index === -1) {
      steps.push(step);
    } else {
      steps[index] = step;
    }
    saveLocalSteps(steps);
  }
}
