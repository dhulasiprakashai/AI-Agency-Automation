# AI Agency Automation System
## Antigravity AI Build Specification

### 1. Project Overview

Build a production-ready web application called **AI Agency Automation System**.

The application is a portfolio/demo project designed to show how an AI-powered digital agency can automate lead management, lead qualification, proposal generation, follow-ups, CRM updates, and reporting.

The system should be built in a clean, scalable way so it can later be extended with more automations and third-party integrations.

### 2. Primary Goal

Create a working AI automation platform with this core workflow:

**Lead Capture → Lead Analysis → Lead Scoring → AI Proposal → CRM Update → Follow-up → Dashboard Analytics**

The application must be usable as a real demo for potential freelance clients.

---

# 3. Technology Stack

Use:

- Next.js latest stable version
- React
- TypeScript
- App Router
- Tailwind CSS
- ESLint
- Supabase PostgreSQL
- Supabase Auth
- OpenAI API
- Recharts
- shadcn/ui where useful
- Lucide icons
- Git/GitHub

Use reusable components and a clean architecture.

---

# 4. Important Development Rules

1. Build the application in the current project folder.
2. Do not delete or overwrite unrelated user files.
3. Use TypeScript throughout the project.
4. Use reusable components instead of duplicating code.
5. Keep the UI responsive for desktop, tablet, and mobile.
6. Use realistic demo data when external APIs are not configured.
7. Keep API keys and secrets in environment variables.
8. Never expose private API keys in frontend code.
9. Add loading, empty, success, and error states.
10. Use accessible forms, labels, buttons, and navigation.
11. Keep the project production-ready and easy to maintain.
12. Do not build fake integrations that pretend to be connected. Clearly separate demo/mock mode from real API mode.

---

# 5. Product Design

## Visual Style

Create a premium modern SaaS dashboard.

Style:
- Clean
- Professional
- Minimal
- Modern
- Business-focused
- Soft rounded cards
- Subtle shadows
- Good spacing
- Responsive layout
- Professional typography
- Light theme first
- Optional dark mode if it can be implemented cleanly

Avoid:
- Excessive gradients
- Clutter
- Huge decorative elements
- Unnecessary animations
- Generic template appearance

---

# 6. Main Application Layout

Create:

## Sidebar

Navigation:

- Dashboard
- Leads
- AI Analyzer
- Proposals
- Follow-ups
- Analytics
- Automations
- Settings

At the bottom:
- User profile
- Logout

## Top Header

Include:
- Page title
- Search
- Notifications
- User profile/menu

---

# 7. Dashboard

Create a professional dashboard homepage.

Show KPI cards:

- Total Leads
- Hot Leads
- Proposals Generated
- Follow-ups Due
- Conversion Rate

Create charts:

1. Leads over time
2. Lead status distribution
3. Proposal generation trend
4. Conversion trend

Create sections:

### Recent Leads
Columns:
- Name
- Company
- Service
- Budget
- Lead Score
- Status
- Created Date

### Recent Activity
Examples:
- New lead received
- AI analysis completed
- Proposal generated
- Follow-up scheduled

### Automation Status
Show:
- Active automations
- Successful runs
- Failed runs
- Pending actions

---

# 8. Lead Management

Create a complete lead management module.

## Lead Fields

- ID
- Full Name
- Company
- Email
- Phone
- Service Required
- Requirements
- Budget
- Source
- Status
- Lead Score
- AI Summary
- Recommended Action
- Created At
- Updated At

## Lead Status

- New
- Contacted
- Qualified
- Proposal Sent
- Negotiation
- Won
- Lost

## Features

- Add lead
- Edit lead
- Delete lead
- View lead
- Search
- Filter
- Sort
- Pagination
- Status update
- AI analysis button
- Generate proposal button
- Schedule follow-up

Create a clean lead detail page/drawer.

---

# 9. AI Lead Analyzer

Create an AI-powered lead analysis workflow.

When the user clicks **Analyze Lead**, send the lead information to the backend AI endpoint.

The AI should return structured information:

- Lead Score: Hot / Warm / Cold
- Requirement Summary
- Customer Intent
- Estimated Value
- Recommended Service
- Recommended Next Action
- Risk/Concern Notes

Example:

Lead:
- Service: E-commerce website
- Budget: $2,000
- Requirement: Build an online store

AI result:

- Lead Score: Hot
- Intent: High
- Summary: Client needs an e-commerce website with online payments.
- Recommended Action: Schedule a discovery call.
- Priority: High

IMPORTANT:
The AI output must be validated before saving.

Create graceful fallback behavior when the OpenAI API key is not configured.

---

# 10. AI Proposal Generator

Create a proposal generation feature.

Input:
- Client name
- Company
- Service
- Requirements
- Budget
- Timeline
- Key deliverables

The AI should generate:

- Professional greeting
- Requirement summary
- Proposed solution
- Deliverables
- Timeline
- Pricing placeholder
- Next steps
- Professional closing

Allow the user to:

- Generate proposal
- Regenerate
- Edit
- Save
- Copy
- Download/print later

Store proposals in the database.

---

# 11. Follow-up Management

Create follow-up functionality.

Fields:

- Lead
- Follow-up Type
- Due Date
- Status
- Notes

Statuses:
- Pending
- Completed
- Skipped

Types:
- Email
- Call
- WhatsApp
- Meeting
- Proposal follow-up

Dashboard should show follow-ups due today.

---

# 12. Automation Module

Create an automation management page.

Show automation workflows such as:

### Automation 1
New Lead → AI Analyze → Save Score

### Automation 2
Qualified Lead → Generate Proposal

### Automation 3
Proposal Sent → Schedule Follow-up

### Automation 4
Follow-up Due → Create Reminder

Show:
- Automation name
- Trigger
- Action
- Status
- Last run
- Success count
- Failure count

For this first version, build the workflow engine as a clean application-level simulation/automation layer.

Do not claim external automation tools are connected unless credentials are configured.

Prepare the architecture so later it can integrate with:
- n8n
- Make
- Zapier
- Gmail
- Slack
- HubSpot
- ClickUp

---

# 13. Analytics

Create an analytics page with:

- Total leads
- Qualified leads
- Won leads
- Lost leads
- Proposal count
- Conversion rate
- Estimated pipeline value
- Follow-up completion rate

Charts:
- Lead trend
- Lead source
- Status distribution
- Pipeline value
- Monthly conversions

Use Recharts.

---

# 14. Database Design

Prepare Supabase/PostgreSQL schema.

## Table: leads

Fields:

- id UUID primary key
- full_name text
- company text
- email text
- phone text
- service_required text
- requirements text
- budget numeric
- source text
- status text
- lead_score text
- ai_summary text
- recommended_action text
- created_at timestamp
- updated_at timestamp

## Table: proposals

Fields:

- id UUID primary key
- lead_id UUID foreign key
- title text
- content text
- status text
- created_at timestamp
- updated_at timestamp

## Table: followups

Fields:

- id UUID primary key
- lead_id UUID foreign key
- type text
- due_date timestamp
- status text
- notes text
- created_at timestamp
- updated_at timestamp

## Table: automation_runs

Fields:

- id UUID primary key
- automation_name text
- trigger_type text
- status text
- lead_id UUID nullable
- output_summary text
- error_message text nullable
- created_at timestamp

## Table: profiles

Fields:

- id UUID
- full_name text
- email text
- role text
- avatar_url text nullable
- created_at timestamp

Use Row Level Security where appropriate.

---

# 15. Authentication

Prepare Supabase authentication.

Support:
- Email/password login
- Logout
- Protected dashboard routes

Roles can initially be:
- Admin
- Manager
- Staff

Ensure users cannot access the dashboard without authentication.

---

# 16. API Architecture

Create server-side API routes or server actions for:

- Lead CRUD
- AI lead analysis
- AI proposal generation
- Proposal CRUD
- Follow-up CRUD
- Automation execution
- Dashboard analytics

Suggested endpoints:

- /api/leads
- /api/leads/[id]
- /api/ai/analyze-lead
- /api/ai/generate-proposal
- /api/proposals
- /api/followups
- /api/automations/run
- /api/analytics

Use strong validation and error handling.

---

# 17. OpenAI Integration

Create a server-side OpenAI service.

Environment variable:

OPENAI_API_KEY=

Use structured JSON output where possible.

The AI service should handle:
- Lead analysis
- Proposal generation

Do not expose OPENAI_API_KEY to the browser.

Create a clear fallback/mock mode for local demonstration.

Example mock message:
"Demo mode: OpenAI API key not configured."

---

# 18. Supabase Integration

Prepare:

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

Never expose the service role key to client-side code.

Create:
- Browser client
- Server client
- Database utilities
- Typed database access where practical

---

# 19. Folder Structure

Use a clean structure similar to:

src/
  app/
    dashboard/
    leads/
    proposals/
    followups/
    analytics/
    automations/
    settings/
    api/
  components/
    ui/
    dashboard/
    leads/
    proposals/
    followups/
    automations/
  lib/
    supabase/
    openai/
    validations/
    utils/
  types/
  hooks/

Keep the architecture easy to extend.

---

# 20. Validation

Use proper validation for forms and APIs.

Validate:
- Required fields
- Email addresses
- Numeric budgets
- Status values
- IDs
- AI output structure

Show useful user-friendly error messages.

---

# 21. Demo Data

Include realistic demo data so the application looks complete even without APIs.

Create at least:
- 10 sample leads
- 5 proposals
- 8 follow-ups
- Several automation runs

Examples of services:
- Website Development
- SEO
- Google Ads
- Social Media Marketing
- Branding
- Content Creation
- CRM Automation

---

# 22. Portfolio Presentation

Make the project visually impressive enough for a Freelancer.com portfolio.

Create:
- Professional dashboard
- Smooth navigation
- Realistic charts
- AI analysis UI
- Proposal editor
- Automation activity
- Clean lead management

The project should clearly communicate:

**"AI-powered agency operations automation."**

---

# 23. Future Integrations

Prepare the architecture for future integrations.

Potential integrations:
- Gmail
- Google Calendar
- Slack
- HubSpot
- GoHighLevel
- ClickUp
- Notion
- Google Sheets
- Zapier
- Make
- n8n
- WhatsApp Business API

Do not implement all of these in Phase 1.

---

# 24. Development Phases

## Phase 1 — Foundation

Build:
- Next.js setup
- Tailwind
- Layout
- Sidebar
- Header
- Authentication structure
- Dashboard shell
- Database setup structure

## Phase 2 — Core CRM

Build:
- Lead management
- Lead CRUD
- Search/filter
- Lead details
- Supabase integration

## Phase 3 — AI

Build:
- AI lead analysis
- AI scoring
- AI proposal generator
- OpenAI integration
- Fallback demo mode

## Phase 4 — Automation

Build:
- Follow-ups
- Automation workflows
- Automation execution logs
- Dashboard automation status

## Phase 5 — Analytics

Build:
- KPI cards
- Charts
- Pipeline analytics
- Conversion analytics

## Phase 6 — Polish

Complete:
- Responsive design
- Loading states
- Empty states
- Error handling
- Accessibility
- Validation
- Performance
- README
- Deployment instructions

---

# 25. Testing Requirements

Before considering the project complete:

- Run lint
- Run type checks
- Build successfully
- Test authentication
- Test lead CRUD
- Test AI analysis
- Test proposal generation
- Test follow-up creation
- Test dashboard data
- Test responsive layouts

Fix all critical errors.

---

# 26. Documentation

Create a professional README with:

- Project overview
- Features
- Tech stack
- Setup instructions
- Environment variables
- Supabase setup
- OpenAI setup
- Database setup
- Development commands
- Build commands
- Deployment instructions
- Demo account instructions

---

# 27. Deployment Preparation

Prepare the project for Vercel deployment.

Make sure:
- Environment variables are documented
- No secrets are committed
- Production build works
- Database configuration is documented
- API routes work in production

---

# 28. Final Acceptance Criteria

The project is complete when:

1. The application starts successfully.
2. Authentication works.
3. Dashboard loads correctly.
4. Leads can be created, edited, viewed, filtered, and deleted.
5. AI lead analysis works when OpenAI is configured.
6. Demo mode works without OpenAI credentials.
7. AI proposals can be generated and saved.
8. Follow-ups can be created and tracked.
9. Automation runs are visible.
10. Analytics charts use real database/demo data.
11. Supabase integration is structured correctly.
12. No API secrets are exposed to the client.
13. The application is responsive.
14. The codebase is clean and reusable.
15. README documentation is complete.
16. Production build succeeds.

---

# 29. Antigravity Agent Instructions

Work as a senior full-stack engineer and AI automation architect.

Do not try to create every future feature in one step.

Build incrementally and verify each phase before moving to the next.

When a dependency, API, database connection, or environment variable is missing:
- explain the issue clearly
- create a safe placeholder/mock mode where appropriate
- do not hard-code secrets

After every major phase:
- run checks
- fix errors
- confirm the application still starts
- summarize what was completed

Prioritize:
1. Working software
2. Clean architecture
3. Correct data flow
4. Secure API handling
5. Professional UI
6. Easy future expansion

Start by implementing **Phase 1 — Foundation** first.
