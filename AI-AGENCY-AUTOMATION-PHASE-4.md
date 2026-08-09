# AI Agency Automation System
# PHASE 4 — AUTOMATION ENGINE

## 1. Phase Objective

Phase 1, Phase 2, and Phase 3 are complete.

Now implement **PHASE 4 — AUTOMATION ENGINE**.

Goal:

**Lead Capture → CRM → AI Analysis → AI Score → AI Summary → AI Proposal → Follow-up → Notification → Automation Log**

Do not start Phase 5.

---

## 2. Phase 4 Scope

Implement:

- Automation management
- Automation triggers
- Automation actions
- Workflow execution
- Automation run logs
- Automation step logs
- Follow-up management
- Reminder management
- In-app notifications
- Pabbly webhook preparation
- n8n integration preparation
- Generic webhook support
- Retry handling
- Failure handling
- Duplicate prevention
- Enable/disable workflows
- Manual Run Now
- Human approval checkpoints
- Demo automation mode
- Audit-friendly execution history

Do NOT implement:

- Advanced analytics
- Full reporting suite
- Advanced KPI dashboards
- Multi-tenant SaaS architecture
- Billing/subscription module
- Mobile application

Those belong to Phase 5 or future versions.

---

## 3. Preserve Existing Features

Do NOT break:

- Dashboard
- Leads CRM
- Staff Add Lead
- Google Form → Google Sheets → Pabbly → Supabase flow
- Lead CRUD
- Search
- Filters
- Sorting
- Pagination
- AI Lead Analyzer
- AI Lead Scoring
- AI Summary
- AI Proposal Generator
- Proposal Management
- Authentication
- Existing navigation
- Existing styling

Reuse existing components and services.

---

## 4. Automation Principles

Automation must be:

- Reliable
- Transparent
- Testable
- Safe
- Observable
- Idempotent where possible
- Human-controlled for important actions

AI may generate or recommend content.

AI must NOT perform irreversible business actions without an approval checkpoint.

Example:

**AI Proposal Draft → Human Review → Mark Ready → Optional Send**

Not:

**AI Proposal Draft → Automatically send**

---

## 5. Core Workflow

Implement this logical flow:

```text
LEAD CREATED
      ↓
RUN AI ANALYSIS
      ↓
SAVE AI RESULT
      ↓
CHECK LEAD SCORE
      ↓
IF HOT/WARM
      ↓
CREATE FOLLOW-UP
      ↓
OPTIONALLY GENERATE PROPOSAL
      ↓
CREATE NOTIFICATION
      ↓
LOG AUTOMATION RUN
```

Keep the workflow modular.

---

## 6. Automation Management Page

Create or enhance:

`/automations`

Show:

- Automation Name
- Trigger
- Actions
- Status
- Last Run
- Successful Runs
- Failed Runs
- Updated At
- Actions

Statuses:

- Active
- Paused
- Draft
- Error

Actions:

- View
- Edit
- Enable
- Disable
- Run Now
- View Logs

---

## 7. Initial Workflows

### Workflow 1 — New Lead Processing

Trigger:

**Lead Created**

Actions:

1. Analyze lead with AI.
2. Save AI result.
3. Update lead score.
4. Create follow-up based on priority.
5. Create notification.
6. Log execution.

### Workflow 2 — Hot Lead Priority

Trigger:

**Lead Analyzed**

Condition:

`lead_score = Hot`

Actions:

1. Create high-priority follow-up.
2. Create notification.
3. Update lead priority.
4. Log execution.

### Workflow 3 — Proposal Follow-up

Trigger:

**Proposal Status = Sent**

Actions:

1. Create follow-up.
2. Set due date.
3. Create reminder.
4. Log execution.

### Workflow 4 — Follow-up Reminder

Trigger:

**Follow-up Due**

Actions:

1. Create notification.
2. Keep reminder pending until user action.
3. Log execution.

Do not automatically send external email unless explicitly configured.

---

## 8. Trigger Types

Create a reusable trigger model.

Initial types:

```text
Lead Created
Lead Updated
Lead Analyzed
Lead Score Changed
Proposal Created
Proposal Status Changed
Follow-up Created
Follow-up Due
Manual Trigger
Webhook Trigger
```

Design code so additional triggers can be added easily.

---

## 9. Action Types

Create a reusable action model.

Initial actions:

```text
Analyze Lead
Update Lead
Create Follow-up
Update Follow-up
Create Proposal
Generate Proposal
Create Notification
Send Webhook
Log Automation
Request Human Approval
```

Keep external integrations optional.

---

## 10. Conditions

Support basic conditions:

```text
Lead Score = Hot
Lead Score = Warm
Lead Score = Cold

Status = New
Status = Qualified
Status = Won
Status = Lost

Priority = High
Proposal Status = Sent
Follow-up Status = Pending
```

Support simple AND conditions initially.

Example:

```text
Lead Score = Hot
AND
Status = Qualified
```

Do not build a complex visual workflow builder.

---

## 11. Manual Run

Each active workflow should provide:

**Run Now**

Requirements:

1. Ask for confirmation.
2. Show workflow name.
3. Execute safely.
4. Show progress.
5. Display success/failure.
6. Save automation log.

---

## 12. Automation Engine

Create a reusable service.

Suggested architecture:

```text
AutomationEngine
  ├── loadWorkflow()
  ├── validateTrigger()
  ├── evaluateConditions()
  ├── executeActions()
  ├── recordStepResult()
  ├── recordFinalResult()
  ├── handleRetry()
  └── notifyFailure()
```

Do not tightly couple the engine to UI components.

---

## 13. Automation Steps

Each run should have visible steps.

Example:

```text
Run #1024

1. Lead Created       ✅
2. AI Analysis        ✅
3. Save AI Result     ✅
4. Create Follow-up   ✅
5. Notification       ✅
6. Completed          ✅
```

If a step fails:

```text
1. Lead Created       ✅
2. AI Analysis        ✅
3. Save AI Result     ✅
4. Create Follow-up   ❌
5. Notification       ⏸
6. Failed
```

Store errors safely.

---

## 14. Automation Run Logs

Create persistent logs with:

```text
id
automation_id
trigger_type
entity_type
entity_id
status
started_at
completed_at
duration_ms
steps_completed
steps_failed
output_summary
error_message
retry_count
created_at
```

Statuses:

- Running
- Success
- Partial
- Failed
- Cancelled

---

## 15. Automation Logs Page

Create:

`/automations/logs`

Show:

- Run ID
- Automation Name
- Trigger
- Status
- Entity
- Started At
- Completed At
- Duration
- Retry Count
- Actions

Click a run to view execution details.

---

## 16. Execution Detail

Show:

- Automation name
- Trigger
- Entity
- Status
- Timeline
- Step results
- Error details when applicable

Example:

```text
Step 1
AI Analysis
Success

Step 2
Save AI Result
Success

Step 3
Create Follow-up
Failed
```

---

## 17. Retry Handling

If an action fails:

- Record failure.
- Allow retry.
- Avoid duplicating already successful actions.
- Limit retries.

Initial maximum retry attempts:

**3**

Do not retry forever.

---

## 18. Duplicate Prevention

The same event must not create duplicate follow-ups or proposals.

Use an idempotency key or equivalent, for example:

```text
automation_id + trigger_event_id
```

Before an action executes, check whether the same action for the same event already succeeded.

If already processed:

**Already processed — skipped**

---

## 19. Follow-up Management

Create or enhance:

`/followups`

Fields:

```text
id
lead_id
type
due_date
status
priority
notes
created_by
created_at
updated_at
```

Types:

- Email
- Call
- WhatsApp
- Meeting
- Proposal Follow-up
- General Reminder

Statuses:

- Pending
- Completed
- Skipped
- Overdue

Priorities:

- High
- Medium
- Low

---

## 20. Follow-up Rules

Default demo rules:

Hot:

```text
Priority = High
Due Date = 1 day
Type = Call
```

Warm:

```text
Priority = Medium
Due Date = 3 days
Type = Email
```

Cold:

```text
Priority = Low
Due Date = 7 days
Type = Email
```

Make rules easy to modify later.

---

## 21. Follow-up Dashboard

Show:

- Due Today
- Overdue
- Upcoming
- Completed
- High Priority

Allow:

- Mark Completed
- Reschedule
- Edit
- Delete
- View Lead

---

## 22. Notification System

Create in-app notifications.

Examples:

- Hot lead detected
- AI proposal generated
- Follow-up due today
- Automation failed
- Proposal needs review

Fields:

```text
id
user_id
type
title
message
entity_type
entity_id
read
created_at
```

Types:

- Lead
- Proposal
- Follow-up
- Automation
- System

---

## 23. Notification UI

Add a notification icon to the existing header.

Support:

- Unread count
- Notification list
- Mark as read
- Mark all as read
- Open related entity

Only important business events should generate notifications.

---

## 24. Human Approval

Create approval checkpoints.

Use for important actions such as:

- Sending a proposal
- Sending external email
- Approving important AI-generated content

Statuses:

- Pending Approval
- Approved
- Rejected

Required approvals must never be silently bypassed.

---

## 25. Pabbly Integration Preparation

Preserve the existing:

**Google Form → Google Sheets → Pabbly → Supabase**

flow.

Add support for Pabbly-triggered webhook events.

Possible flow:

```text
External Event
   ↓
Pabbly
   ↓
Webhook
   ↓
Automation API
   ↓
Automation Engine
   ↓
CRM / AI / Follow-up / Notification
```

If credentials/webhooks are unavailable:

Use Demo Mode.

Do not claim the integration is live when it is not.

---

## 26. Pabbly Webhook Endpoint

Create:

`/api/webhooks/pabbly`

Requirements:

- Validate payload
- Authenticate webhook
- Reject invalid requests
- Prevent duplicate events
- Store webhook event
- Trigger automation safely

Use:

```env
PABBLY_WEBHOOK_SECRET=
```

Never hard-code the secret.

---

## 27. n8n Integration Preparation

Prepare extension points for n8n.

Example:

```text
CRM
 ↓
Webhook
 ↓
n8n
 ↓
External Service
 ↓
Webhook Back
 ↓
CRM
```

The application must work without n8n.

Do not require n8n for core functionality.

---

## 28. Generic Webhook Action

Support a reusable webhook action.

Configuration:

```text
URL
Method
Headers
Payload
Timeout
Retry
```

Methods:

- POST
- GET

Validate URLs and prevent unsafe arbitrary internal/private network access.

---

## 29. Automation Configuration

Suggested model:

```text
Automation
  id
  name
  description
  status
  trigger_type
  conditions
  actions
  requires_approval
  created_at
  updated_at
```

Actions must be ordered.

Example:

```text
1. Analyze Lead
2. Update Lead
3. Create Follow-up
4. Create Notification
5. Log Automation
```

---

## 30. Demo Mode

If external integrations are unavailable:

Show:

**Demo Automation Mode**

Simulate safely:

- Webhook received
- AI analysis
- Follow-up creation
- Notification
- Automation logging

Never pretend an external email/platform actually received data.

Clearly label simulated actions.

---

## 31. Automation UI

Create a professional automation dashboard.

### Automation Cards

Show:

- Name
- Description
- Trigger
- Status
- Last Run
- Success Rate
- Run Now

### Recent Runs

Show:

- Automation
- Status
- Trigger
- Time
- Duration

### Health

Show:

- Active Automations
- Successful Runs
- Failed Runs
- Pending Approvals

---

## 32. Automation History

Allow filtering by:

- Automation
- Status
- Date
- Trigger
- Entity type

Default sort:

Newest first.

---

## 33. Database Tables

Add or extend:

### automations

```text
id                  uuid primary key
name                text
description         text
status              text
trigger_type        text
conditions_json     jsonb
actions_json        jsonb
requires_approval   boolean
created_at          timestamptz
updated_at          timestamptz
```

### automation_runs

```text
id
automation_id
trigger_type
entity_type
entity_id
status
started_at
completed_at
duration_ms
steps_completed
steps_failed
output_summary
error_message
retry_count
created_at
```

### automation_steps

```text
id
run_id
step_order
action_type
status
started_at
completed_at
input_summary
output_summary
error_message
retry_count
created_at
```

### followups

```text
id
lead_id
type
due_date
status
priority
notes
created_by
created_at
updated_at
```

### notifications

```text
id
user_id
type
title
message
entity_type
entity_id
read
created_at
```

### webhook_events

```text
id
source
event_type
external_event_id
payload_json
status
processed_at
error_message
created_at
```

Use JSON/JSONB where appropriate.

---

## 34. API Routes

Suggested:

```text
/api/automations
/api/automations/[id]
/api/automations/[id]/run
/api/automations/logs
/api/automations/logs/[id]

/api/followups
/api/followups/[id]

/api/notifications
/api/notifications/[id]

/api/webhooks/pabbly
/api/webhooks/generic
```

Use server-side validation.

---

## 35. Permissions

Authorized users can:

- Create automations
- Edit automations
- Enable/disable automations
- Run automations
- View logs
- Approve actions

Roles:

- Admin
- Manager
- Staff

Staff should not change sensitive automation configuration unless explicitly allowed.

---

## 36. Security

Never:

- Hard-code secrets
- Expose webhook secrets
- Expose Supabase service role key
- Allow unsafe arbitrary URL execution
- Trust unvalidated webhook payloads
- Run irreversible actions without approval

Validate all inputs.

Use authentication and authorization.

---

## 37. Testing Scenarios

### Scenario 1 — New Lead

```text
Create Lead
→ Automation triggers
→ AI analysis
→ Lead updated
→ Follow-up created
→ Notification created
→ Run log saved
```

### Scenario 2 — Hot Lead

```text
Lead Score = Hot
→ High Priority Follow-up
→ Notification
→ Log
```

### Scenario 3 — Proposal Sent

```text
Proposal Status = Sent
→ Follow-up created
→ Reminder created
→ Log
```

### Scenario 4 — Follow-up Due

```text
Follow-up due
→ Notification
→ Log
```

### Scenario 5 — Failure

```text
Action fails
→ Step Failed
→ Run Failed/Partial
→ Error stored
→ Retry available
```

### Scenario 6 — Duplicate Event

Submit the same event twice.

Expected:

```text
First event → Processed
Second event → Already processed / skipped
```

---

## 38. Demo End-to-End Test

Verify this works without external integrations:

```text
Create Lead
 ↓
Run Automation
 ↓
AI Analysis
 ↓
Follow-up
 ↓
Notification
 ↓
Automation Log
```

Clearly label simulated external actions.

---

## 39. UX Requirements

Use:

- Confirmation dialogs
- Toast messages
- Loading states
- Empty states
- Error states
- Success states
- Skeletons
- Clear statuses
- Progress indicators

Make automation activity understandable to non-technical users.

---

## 40. Responsive and Accessible Design

Test:

- Desktop
- Laptop
- Tablet
- Mobile

Ensure:

- Accessible labels
- Keyboard navigation
- Focus management
- Accessible dialogs
- Readable status indicators
- Meaningful button text

---

## 41. Documentation

Update README with:

- Automation architecture
- Workflow list
- Environment variables
- Pabbly webhook setup
- n8n extension points
- Demo mode
- Automation testing
- Troubleshooting

Document only environment variables actually used.

---

## 42. Verification

After implementation:

1. Run lint.
2. Run TypeScript checks.
3. Run production build.
4. Fix errors.
5. Test automation engine.
6. Test follow-ups.
7. Test notifications.
8. Test webhook validation.
9. Test duplicate prevention.
10. Test Demo Mode.
11. Verify Phase 1–3 remain functional.

---

## 43. Acceptance Criteria

Phase 4 is complete when:

1. Automation management page works.
2. Workflows can be viewed.
3. Workflows can be enabled/disabled.
4. Run Now works.
5. Lead-created automation works.
6. Hot-lead automation works.
7. Proposal-follow-up automation works.
8. Follow-up reminder automation works.
9. Follow-ups can be created and managed.
10. Notifications work.
11. Automation logs are stored.
12. Automation step logs are stored.
13. Failed steps are visible.
14. Retry is available.
15. Duplicate execution is prevented.
16. Human approval state works.
17. Pabbly webhook endpoint is prepared securely.
18. Demo automation mode works without external integrations.
19. Phase 3 AI features still work.
20. Phase 2 CRM still works.
21. No API secrets are exposed.
22. Lint passes.
23. TypeScript checks pass.
24. Production build succeeds.

---

## 44. Explicit Phase Boundary

DO NOT implement Phase 5.

Do not add:

- Advanced analytics
- Full reporting
- Business intelligence dashboards
- Multi-branch analytics
- Subscription billing
- SaaS multi-tenancy
- Mobile application

---

## 45. Antigravity Agent Instructions

Act as a senior full-stack engineer and automation architect.

Before changing code:

1. Read Phase 1, Phase 2, and Phase 3 implementation.
2. Inspect routes, services, database utilities, and components.
3. Reuse the current architecture.
4. Do not rebuild working CRM or AI functionality.
5. Preserve Google Form → Sheets → Pabbly → Supabase integration.
6. Preserve Demo Mode.
7. Preserve OpenAI real and Demo modes.

When an external integration is unavailable:

- Use Demo Mode.
- Clearly label simulated actions.
- Do not fake external delivery.

After implementation:

1. Run lint.
2. Run TypeScript checks.
3. Run production build.
4. Fix errors.
5. Test each workflow.
6. Test retry behavior.
7. Test duplicate prevention.
8. Test notifications.
9. Test follow-ups.
10. Test webhook validation.
11. Verify Phase 1–3.
12. Summarize files created/modified.

DO NOT automatically continue to Phase 5.

---

# START PHASE 4 NOW

Inspect the existing project first.

Implement **PHASE 4 — AUTOMATION ENGINE**.

Main demo workflow:

**Lead Created → AI Analysis → Lead Score → Follow-up → Notification → Automation Log**

Also implement:

**Proposal Sent → Follow-up → Reminder**

and:

**Follow-up Due → Notification**

Preserve all existing functionality.

Finish Phase 4, test it, and stop.
