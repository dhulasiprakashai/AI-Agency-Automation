# AI Agency Operations Automation System

A production-ready Next.js web application showcasing how an AI-powered digital agency automates lead management, lead qualification, proposal generation, follow-up alerts, CRM updates, and execution reporting.

This system combines an AI-driven workflow engine with a premium SaaS dashboard, supporting both **live Supabase + OpenAI integration** and a **zero-config local storage fallback (Demo Mode)**.

---

## 1. Project Overview & Main Features

The application orchestrates the entire lifecycle of agency leads:
* **Lead Capture & CRM Portal**: A unified dashboard listing all inbound leads with sorting, filtering, and CRUD operations.
* **AI Lead Intelligence**: Interactive tools to analyze requirements, extract customer intent, score leads (Hot/Warm/Cold), recommend matching services, and flag risk areas.
* **AI Proposal Generator**: An editor to draft, edit, copy, and print highly personalized sales proposals based on lead requirements and budgets.
* **Follow-up Management**: Automated tasks (Calls, Emails, Meetings) generated dynamically from lead prioritization metrics.
* **Automation Management Console**: An split-panel workspace allowing administrators to enable/disable workflows, choose test leads, manually trigger executions, and view real-time log checks.
* **Execution Monitoring & Auditing**: Run logs and step checklists displaying timestamps, status (Success/Failed/Skipped), durations, output logs, and failure details.

---

## 2. System Architecture & Automation Engine

```mermaid
graph TD
    A[Lead Event / Trigger] --> B[AutomationEngine.trigger]
    B --> C[Fetch Active Workflows]
    C --> D{Evaluate Conditions?}
    D -- Yes --> E{Check Duplicate?}
    D -- No --> F[Skip Execution]
    E -- Fresh --> G[Execute Workflow]
    E -- Duplicate --> H[Skip & Log Skipped]
    G --> I[Execute Action 1: AI Analyze]
    I --> J[Write-back Lead updates]
    J --> K[Trigger: Lead Analyzed]
    G --> L[Execute Action 2: Update Lead]
    G --> M[Execute Action 3: Create Follow-up]
    G --> N[Execute Action 4: Create Notification]
    G --> O[Execute Action 5: Log Automation]
    G --> P[Save Runs/Steps Logs]
```

### Automation Execution Engine
The `AutomationEngine` is a core service ([src/lib/automation/engine.ts](file:///e:/Projects/AI-Agency%20Automation/src/lib/automation/engine.ts)) designed to execute multi-step workflows. It is decoupled from the UI layers and can be triggered programmatically in response to business events:
* **Trigger Types**:
  * `Lead Created`
  * `Lead Analyzed`
  * `Proposal Status = Sent`
  * `Follow-up Due`
* **Condition Operators**:
  Workflows support conditional criteria evaluating Lead fields (e.g. `lead_score`, `status`, `priority`).
  * Supported operators: `equals`, `not_equals`, `greater_than`, `less_than`, `contains`, `exists`.
  * Support for grouped logical matches: `AND` / `OR`.
* **Action Types**:
  1. `Analyze Lead`: Sends the lead to the OpenAI pipeline, updates lead profile scoring, and dispatches the downstream `Lead Analyzed` trigger.
  2. `Update Lead`: Syncs AI lead scores back to the CRM and changes the CRM status.
  3. `Create Follow-up`: Creates high, medium, or low-priority calls/emails with dynamic due dates depending on the lead score.
  4. `Create Notification`: Pushes system alert notifications to the user interface header widget.
  5. `Generate Proposal`: Prepares proposal drafts and flags human-approval checkpoints.
  6. `Log Automation`: Commits workflow execution state to audit logs.

### Execution Safeguards
* **Duplicate Protection (Idempotency)**: Prevents redundant follow-ups or duplicate runs. Before triggering a workflow, the engine performs a lookup matching the `automation_id`, `trigger_type`, `entity_id`, and `status = Success`. If a successful run already exists, the execution is skipped.
* **Recursive Execution Protection**: Prevents infinite loops. The engine updates the lead's state and writes back AI analysis fields first. The downstream trigger `Lead Analyzed` is dispatched only after this write-back boundary completes successfully, ensuring single-pass execution.

---

## 3. Integrations & Demo Fallback Behavior

The application is built to run seamlessly in two modes:

### A. Real API Mode (Supabase + OpenAI)
If environment credentials are set:
* **Supabase Database**: Stores leads, proposals, follow-ups, and audit records in PostgreSQL tables. 
* **Row Level Security (RLS)**: The database is secured with RLS policies allowing authenticated users to select/manage records.
* **OpenAI API**: Uses `gpt-4o` to perform lead analysis and draft proposals.
* **Pabbly Webhooks**: Supports an incoming webhook API endpoint (`/api/webhooks/pabbly`) to capture leads from Google Forms or Google Sheets.

### B. Demo Fallback Mode (Zero-Config Local Storage)
If database and OpenAI credentials are not provided:
* The application runs locally using mock services.
* Data updates (leads, proposals, runs, steps) are persisted directly to the browser's `localStorage` using local keys:
  * `ai-agency-leads-db`
  * `ai-agency-proposals-db`
  * `ai-agency-runs-db`
  * `ai-agency-steps-db`
* The AI Analyzer and Proposal Generator return simulated analysis payloads.

---

## 4. Database Setup & SQL Schema

The database relies on five primary tables defined in [schema.sql](file:///e:/Projects/AI-Agency%20Automation/schema.sql):

```sql
-- Leads Table
CREATE TABLE public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    company TEXT,
    email TEXT,
    phone TEXT,
    service_required TEXT,
    requirements TEXT,
    budget NUMERIC,
    source TEXT,
    status TEXT DEFAULT 'New',
    lead_score TEXT DEFAULT 'Cold',
    ai_summary TEXT,
    recommended_action TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Automation Runs Table
CREATE TABLE public.automation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    automation_id UUID REFERENCES public.automations(id) ON DELETE CASCADE,
    trigger_type TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    status TEXT NOT NULL, -- 'Running', 'Success', 'Failed'
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    duration_ms INTEGER,
    steps_completed INTEGER DEFAULT 0,
    steps_failed INTEGER DEFAULT 0,
    output_summary TEXT,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Automation Steps Table
CREATE TABLE public.automation_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID REFERENCES public.automation_runs(id) ON DELETE CASCADE,
    action_type TEXT NOT NULL,
    step_order INTEGER NOT NULL,
    status TEXT NOT NULL, -- 'Pending', 'Running', 'Success', 'Failed'
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    output_summary TEXT,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
```

*To install the database:*
1. Create a new database project in Supabase.
2. Open the **SQL Editor** in the Supabase Dashboard.
3. Paste the contents of [schema.sql](file:///e:/Projects/AI-Agency%20Automation/schema.sql) and execute the query.

---

## 5. Environment Setup & Configuration

1. Create a `.env.local` file by copying the template file:
   ```bash
   cp .env.example .env.local
   ```
2. Populate the parameters in `.env.local` using safe, credentials-verified keys:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
   OPENAI_API_KEY=sk-proj-your-openai-api-key-here
   PABBLY_WEBHOOK_SECRET=your_pabbly_webhook_secret_here
   ```

> [!WARNING]
> Never commit `.env.local` or expose the `SUPABASE_SERVICE_ROLE_KEY` to client-side pages.

---

## 6. Project Structure

```text
src/
├── app/
│   ├── api/                     # Server routes (AI Analysis, Webhooks)
│   ├── dashboard/               # SaaS Portal pages
│   │   ├── automations/         # Split console automation monitoring
│   │   ├── leads/               # CRM table view and creation forms
│   │   ├── proposals/           # Proposal generation and reviews
│   │   └── analytics/           # Conversion and pipeline charts
│   ├── login/                   # Authentication screen
│   └── middleware.ts            # Route auth session checks
├── components/                  # Shared components
├── lib/
│   ├── automation/              # Core execution engine.ts
│   ├── supabase/                # Database clients and fallbacks
│   └── ai/                      # AI lead summaries and prompt engines
└── types/                       # Shared TypeScript definitions
```

---

## 7. Local Development Commands

### Install dependencies
```bash
npm install
```

### Start the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application dashboard.

### Run TypeScript checks
```bash
npm exec tsc -- --noEmit --pretty false
```

### Build the application for production
```bash
npm run build
```

---

## 8. Security & Deployment

* **Security Safeguards**:
  * Server-side database actions (like `AutomationEngine` runs and steps insertions) use the `SUPABASE_SERVICE_ROLE_KEY` to bypass Row Level Security constraints safely without exposing permissions to browser-level anon keys.
  * Webhook validation is executed under `/api/webhooks/pabbly` checking signatures against `PABBLY_WEBHOOK_SECRET`.
* **Vercel Deployment**:
  1. Push the project to GitHub.
  2. Connect the repository to Vercel.
  3. Add environment variables matching `.env.example` in Vercel's Project Settings.
  4. Deploy.
