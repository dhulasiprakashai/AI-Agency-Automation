# AI Agency Automation System
# PHASE 3 — AI ENGINE

## Objective

Phase 1 and Phase 2 are complete.

Implement Phase 3: add AI intelligence to the existing CRM.

Core workflow:

**New Lead → AI Analysis → Lead Score → Requirement Summary → Recommended Action → AI Proposal → Save Proposal**

Do not start Phase 4.

---

## Preserve Existing Features

Do not break or remove:

- Dashboard
- Leads CRM
- Staff Add Lead
- Client Google Form → Google Sheets → Pabbly → Supabase flow
- Supabase integration
- Search
- Filters
- Sorting
- Pagination
- Lead CRUD
- Authentication
- Existing navigation
- Existing styling

Reuse existing components and architecture.

---

## Phase 3 Scope

Implement:

- AI Lead Analyzer
- AI Lead Summary
- AI Lead Scoring
- Customer Intent
- Estimated Value
- Recommended Service
- Recommended Action
- Risk / Concern Analysis
- AI Proposal Generator
- Proposal Management
- OpenAI API integration
- Structured AI output
- Demo AI mode
- AI loading/error/success states
- Database storage for AI results and proposals

Do not implement yet:

- Automatic emails
- Follow-up automation
- Slack automation
- n8n workflows
- Make workflows
- Advanced Pabbly workflows
- External CRM synchronization
- Automatic proposal sending
- Automatic reminders

---

## Technology

Use the existing stack:

- Next.js
- React
- TypeScript
- App Router
- Tailwind CSS
- Supabase PostgreSQL
- Supabase Auth
- shadcn/ui
- Lucide icons
- OpenAI API

Environment variable:

```env
OPENAI_API_KEY=
```

Never expose the API key in browser code.

Never commit secrets to GitHub.

---

## AI Lead Analyzer

On the Lead Detail page add:

**Analyze with AI**

When clicked:

1. Load the lead data.
2. Send relevant data to a server-side AI endpoint.
3. Analyze the lead.
4. Validate the structured response.
5. Save the result.
6. Refresh the UI.
7. Show a success notification.

AI output fields:

```text
lead_score
customer_intent
requirement_summary
estimated_value
recommended_service
recommended_action
risk_notes
priority
```

Allowed lead scores:

- Hot
- Warm
- Cold

Allowed priority:

- High
- Medium
- Low

Customer intent:

- High
- Medium
- Low

---

## AI Behavior

Use a strong system prompt.

The AI acts as an experienced digital agency sales assistant.

The AI should:

- Understand the requirements.
- Identify the service needed.
- Estimate lead quality based only on available information.
- Identify missing information.
- Recommend the next human action.
- Avoid inventing facts.
- Clearly state when information is unknown.

The AI must not claim it contacted a customer.

The AI must not produce a final quotation unless explicitly requested.

---

## Example

Input:

```text
Name: John
Company: ABC Technologies
Service: E-commerce Website
Budget: $5,000
Requirements:
Need an online store with payment gateway,
customer login, product management,
order management and admin dashboard.
```

Example result:

```text
Lead Score: Hot
Customer Intent: High

Requirement Summary:
Client requires a complete e-commerce platform
with payment integration, customer authentication,
product management, order management and admin dashboard.

Estimated Value: High

Recommended Service:
E-commerce Website Development

Recommended Action:
Schedule a discovery call and confirm technical requirements.

Risk Notes:
Payment gateway, hosting and final feature scope need confirmation.

Priority: High
```

---

## Lead Detail UI

Add an AI Analysis section showing:

- Lead Score
- Customer Intent
- Requirement Summary
- Estimated Value
- Recommended Service
- Recommended Action
- Risk Notes
- Priority
- Analysis timestamp

Before analysis:

`AI analysis has not been run yet.`

If currently processing:

`Analyzing lead...`

If analyzed:

Show the saved result and timestamp.

If OpenAI is not configured:

`Demo AI Mode — OpenAI API key is not configured.`

---

## AI Actions

Provide:

- Analyze with AI
- Re-analyze
- Refresh Analysis

Do not automatically call the AI on every page load.

---

## Demo AI Mode

If `OPENAI_API_KEY` is missing:

- Keep the application fully usable.
- Generate realistic demo results based on lead data.
- Clearly label the output as Demo AI Mode.
- Never pretend the result came from OpenAI.

---

## AI Proposal Generator

Add:

**Generate AI Proposal**

Use:

- Lead name
- Company
- Service
- Requirements
- Budget
- Lead score
- AI summary
- Recommended action

Generate:

1. Professional greeting
2. Requirement summary
3. Proposed solution
4. Scope of work
5. Key deliverables
6. Suggested timeline
7. Pricing placeholder
8. Assumptions / notes
9. Next steps
10. Professional closing

Do not invent exact pricing.

The proposal is a draft for human review.

---

## Proposal Management

Create `/proposals`.

Show:

- Proposal title
- Client
- Company
- Service
- Status
- Created date
- Updated date
- Actions

Statuses:

- Draft
- Ready
- Sent
- Accepted
- Rejected

Phase 3 may change these manually.

Do not implement automatic sending.

---

## Proposal Actions

Allow:

- Generate
- View
- Edit
- Save
- Copy
- Print
- Delete
- Regenerate

---

## Proposal Detail

Create:

`/proposals/[id]`

Show:

- Client information
- Company
- Service
- Requirements
- Proposal content
- Status
- Created date
- Updated date

Actions:

- Edit
- Save
- Copy
- Print
- Regenerate

The generated proposal must remain editable by a human.

---

## Database Changes

Extend the existing `leads` table with:

```text
ai_summary
ai_lead_score
ai_customer_intent
ai_estimated_value
ai_recommended_service
ai_recommended_action
ai_risk_notes
ai_priority
ai_analyzed_at
```

Keep all existing lead fields working.

---

## Proposals Table

Create or reuse:

`proposals`

Fields:

```text
id                  uuid primary key
lead_id             uuid foreign key
title               text
content             text
status              text
created_at          timestamptz
updated_at          timestamptz
ai_generated        boolean
ai_model            text nullable
generated_at        timestamptz nullable
```

Relationship:

`proposals.lead_id` → `leads.id`

---

## API Routes

Create or use:

```text
/api/ai/analyze-lead
/api/ai/generate-proposal
/api/proposals
/api/proposals/[id]
```

Operations:

- Analyze Lead: POST
- Generate Proposal: POST
- Get Proposals: GET
- Create Proposal: POST
- Update Proposal: PATCH
- Delete Proposal: DELETE

Use server-side validation.

---

## Structured AI Response

Use structured JSON.

Example:

```json
{
  "lead_score": "Hot",
  "customer_intent": "High",
  "requirement_summary": "Client needs an e-commerce website...",
  "estimated_value": "High",
  "recommended_service": "E-commerce Website Development",
  "recommended_action": "Schedule a discovery call",
  "risk_notes": "Payment gateway and final scope need confirmation",
  "priority": "High"
}
```

Validate the response before saving.

Handle malformed responses safely.

---

## Security

Never:

- Put the OpenAI key in frontend code.
- Store API keys in the database.
- Commit secrets.
- Trust raw AI output without validation.

Use environment variables and server-side calls.

---

## Dashboard Integration

Where practical, show:

- AI analyzed leads
- Hot leads
- Warm leads
- Cold leads
- AI-generated proposals
- High-priority leads

Do not build advanced analytics yet.

---

## AI Analyzer Page

Create or enhance:

`/ai-analyzer`

Show:

- AI analysis overview
- Analyzed leads
- Hot leads
- Warm leads
- Cold leads
- High-priority leads
- Recent analyses

Allow selecting a lead and opening its analysis.

Keep the page simple.

---

## Main Demo Workflow

The main portfolio workflow should be:

```text
Lead
 ↓
Analyze with AI
 ↓
AI Score
 ↓
AI Summary
 ↓
Recommended Action
 ↓
Generate AI Proposal
 ↓
Proposal Draft
 ↓
Human Review
 ↓
Save Proposal
```

---

## UI Requirements

Match the existing dashboard.

Use:

- Cards
- Tables
- Badges
- Dialogs
- Drawers
- Buttons
- Toasts
- Skeleton loaders

Keep AI output easy to read.

Avoid excessive animation.

---

## Demo Data

In demo mode include realistic results for several leads:

- At least 3 Hot
- At least 3 Warm
- At least 2 Cold

Clearly label demo AI results when OpenAI is not connected.

---

## Responsive Design

Test:

- Desktop
- Laptop
- Tablet
- Mobile

AI analysis and proposal editor must remain usable on small screens.

---

## Accessibility

Ensure:

- Buttons have accessible labels.
- Forms have labels.
- Dialogs are keyboard accessible.
- Status is not communicated by color alone.
- Text contrast is readable.

---

## Testing

Test:

### AI analysis
- Lead loads correctly
- AI request works
- Structured response is validated
- Results save
- Results display correctly

### Demo mode
- Works without API key
- Clearly labeled

### Proposal
- Generate
- Save
- Edit
- View
- Delete
- Regenerate

### Errors
- Missing API key
- Invalid AI response
- API failure
- Database failure

### Existing CRM
- Lead CRUD still works
- Search works
- Filters work
- Existing dashboard still works

---

## Build Verification

After implementation:

- Run lint
- Run TypeScript checks
- Run production build
- Fix all errors
- Test development server
- Verify AI pages
- Verify proposals
- Verify CRM

---

## Acceptance Criteria

Phase 3 is complete when:

1. Lead Detail has an Analyze with AI button.
2. AI lead analysis works with OpenAI.
3. Demo AI mode works without OpenAI.
4. AI output is structured and validated.
5. AI score is saved.
6. AI summary is saved.
7. AI customer intent is saved.
8. AI estimated value is saved.
9. AI recommended service is saved.
10. AI recommended action is saved.
11. AI risk notes are saved.
12. AI priority is saved.
13. AI analysis timestamp is saved.
14. Proposals can be generated.
15. Proposals can be edited.
16. Proposals can be saved.
17. Proposals can be viewed.
18. Proposals can be deleted.
19. Proposals can be regenerated.
20. Phase 1 and Phase 2 remain functional.
21. Demo mode is clearly labeled.
22. API secrets are secure.
23. Lint passes.
24. TypeScript checks pass.
25. Production build succeeds.

---

## Explicit Phase Boundary

DO NOT implement Phase 4.

Do not add:

- Automatic emails
- Follow-up automation
- Slack automation
- n8n workflows
- Advanced Pabbly workflows
- External CRM synchronization
- Automatic proposal sending
- Automatic reminders

---

## Antigravity Agent Instructions

Act as a senior full-stack engineer and AI application developer.

Before changes:

1. Read the existing Phase 1 and Phase 2 implementation.
2. Inspect current routes and components.
3. Reuse existing components.
4. Do not rewrite the CRM unnecessarily.
5. Do not break Google Form → Sheets → Pabbly → Supabase integration.

Then implement Phase 3 incrementally.

After implementation:

1. Run lint.
2. Run TypeScript checks.
3. Run production build.
4. Fix all errors.
5. Test Demo AI mode.
6. Test real OpenAI mode if credentials exist.
7. Test proposal generation.
8. Test proposal CRUD.
9. Test existing CRM.
10. Summarize files created/modified.

Do NOT automatically continue to Phase 4.

---

# START PHASE 3 NOW

Inspect the existing project first.

Implement:

**PHASE 3 — AI ENGINE**

Build:

**Lead → AI Analysis → Score → Summary → Recommended Action → AI Proposal → Human Review → Save**

Preserve all existing functionality.

Finish Phase 3, test it, and stop.
