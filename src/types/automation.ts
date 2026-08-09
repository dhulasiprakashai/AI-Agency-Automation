export type AutomationStatus = "Active" | "Paused" | "Draft" | "Error";
export type RunStatus = "Running" | "Success" | "Partial" | "Failed" | "Cancelled";
export type StepStatus = "Success" | "Failed" | "Pending" | "Skipped" | "Retrying";
export type WebhookEventStatus = "Pending" | "Processed" | "Failed" | "Duplicate";

export type AutomationConditionOperator =
  | "equals"
  | "not_equals"
  | "greater_than"
  | "less_than"
  | "contains"
  | "exists";

export interface ConditionRule {
  field: string;
  operator: AutomationConditionOperator;
  value?: unknown;
}

export interface ConditionGroup {
  match: "AND" | "OR";
  rules: ConditionRule[];
}

export type AutomationActionType =
  | "Analyze Lead"
  | "Update Lead"
  | "Create Follow-up"
  | "Create Notification"
  | "Generate Proposal"
  | "Log Automation";

export interface AutomationAction {
  order: number;
  type: AutomationActionType;
  label?: string;
  config?: Record<string, unknown>;
}

export interface Automation {
  id: string;
  name: string;
  description: string;
  status: AutomationStatus;
  trigger_type: string;
  conditions_json: any;
  actions_json: any;
  requires_approval: boolean;
  created_at: string;
  updated_at: string;
  
  // Stats fields populated for management
  last_run_at?: string | null;
  successful_runs?: number;
  failed_runs?: number;
}

export interface AutomationInput {
  name: string;
  description?: string;
  status?: AutomationStatus;
  trigger_type: string;
  conditions_json?: ConditionGroup | Record<string, unknown> | null;
  actions_json?: AutomationAction[];
  requires_approval?: boolean;
}

export interface AutomationRun {
  id: string;
  automation_id: string;
  trigger_type: string;
  entity_type: string;
  entity_id: string;
  status: RunStatus;
  started_at: string;
  completed_at?: string | null;
  duration_ms?: number | null;
  steps_completed: number;
  steps_failed: number;
  output_summary: string;
  error_message?: string | null;
  retry_count: number;
  created_at: string;
  
  // Visual join fields
  automation_name?: string;
}

export interface AutomationStep {
  id: string;
  run_id: string;
  step_order: number;
  action_type: string;
  status: StepStatus;
  started_at: string;
  completed_at?: string | null;
  input_summary?: string | null;
  output_summary?: string | null;
  error_message?: string | null;
  retry_count: number;
  created_at: string;
}

export interface WebhookEvent {
  id: string;
  source: string;
  event_type: string;
  external_event_id: string;
  payload_json: any;
  status: WebhookEventStatus;
  processed_at?: string | null;
  error_message?: string | null;
  created_at: string;
}
