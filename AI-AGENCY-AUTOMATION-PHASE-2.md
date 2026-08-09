# AI Agency Automation System
# PHASE 2 — CORE CRM / LEAD MANAGEMENT

## 1. Phase Objective

Phase 1 Foundation is already completed and the dashboard is running successfully.

Now implement **Phase 2 — Core CRM / Lead Management**.

Primary workflow:

**Create Lead → Save Lead → View Lead → Edit Lead → Search/Filter → Update Status → Delete Lead**

Only build Phase 2 in this task.

---

## 2. Phase 2 Scope

Implement:

- Leads page
- Lead summary cards
- Lead table
- Add Lead form
- Edit Lead
- View Lead
- Delete Lead
- Search
- Filters
- Sorting
- Pagination
- Lead status management
- Lead score management
- Lead detail view
- Supabase/PostgreSQL integration
- TypeScript Lead types
- Form validation
- Loading states
- Empty states
- Error states
- Success notifications
- Demo/mock mode when Supabase is not configured

Do NOT implement:

- AI Lead Analyzer
- AI Proposal Generator
- AI scoring automation
- Follow-up automation
- n8n/Make/Zapier integrations
- External CRM integrations

Those belong to later phases.

---

## 3. Preserve Phase 1

The existing Phase 1 dashboard is working.

Do NOT delete, replace, or break:

- Dashboard
- Sidebar
- Header
- Authentication structure
- Existing navigation
- Existing charts
- Existing styling
- Existing reusable components

The new Leads module must match the existing UI.

---

## 4. Technology

Continue using:

- Next.js
- React
- TypeScript
- App Router
- Tailwind CSS
- Supabase PostgreSQL
- Supabase Auth
- shadcn/ui where appropriate
- Lucide icons

Do not add unnecessary dependencies.

---

## 5. Leads Route

Create:

`/leads`

The existing sidebar item **Leads** must navigate to this route.

Page header:

**Leads**

Subtitle:

**Manage, qualify, and track your agency leads.**

Include:

- Search
- Add Lead button
- Filters

---

## 6. Lead Summary Cards

Create summary cards for:

- Total Leads
- New Leads
- Qualified Leads
- Hot Leads
- Won Leads

Use actual lead data when available.

If Supabase is not configured, use clearly labeled Demo Mode data.

---

## 7. Search

Search by:

- Full Name
- Company
- Email
- Service Required

Search must update results dynamically.

---

## 8. Filters

Create filters for:

### Status

- All
- New
- Contacted
- Qualified
- Proposal Sent
- Negotiation
- Won
- Lost

### Lead Score

- All
- Hot
- Warm
- Cold

### Service

Generate options from available lead data, including:

- Website Development
- SEO
- Google Ads
- Social Media Marketing
- Branding
- Content Creation
- CRM Automation
- Other

Filters must work together.

---

## 9. Sorting

Allow sorting by:

- Created Date
- Name
- Budget
- Status
- Lead Score

Default sorting:

**Newest first**

---

## 10. Pagination

For larger datasets, show:

- Previous
- Next
- Current page
- Total count

Demo can use approximately 10–20 rows per page.

---

## 11. Lead Table

Create a responsive professional table.

Columns:

1. Name
2. Company
3. Email
4. Service
5. Budget
6. Lead Score
7. Status
8. Created Date
9. Actions

Actions:

- View
- Edit
- Delete

Use badges for status and score.

---

## 12. Lead Status

Allowed values:

- New
- Contacted
- Qualified
- Proposal Sent
- Negotiation
- Won
- Lost

---

## 13. Lead Score

Allowed values:

- Hot
- Warm
- Cold

In Phase 2 this is manually selected.

Do not use AI to calculate it yet.

---

## 14. Add Lead Form

Create a professional modal, drawer, or dedicated page.

Fields:

### Full Name
Required.

### Company
Required.

### Email
Required.

### Phone
Optional.

### Service Required
Required.

Options:

- Website Development
- SEO
- Google Ads
- Social Media Marketing
- Branding
- Content Creation
- CRM Automation
- Other

### Requirements
Required textarea.

### Budget
Numeric.

### Source

Options:

- Website
- Google
- LinkedIn
- Facebook
- Referral
- Freelancer
- Upwork
- Fiverr
- Other

### Status

Default:

`New`

### Lead Score

Default:

`Warm`

---

## 15. Form Validation

Validate:

- Full Name required
- Company required
- Valid email
- Service required
- Requirements required
- Budget numeric if supplied
- Valid status
- Valid lead score

Use clear messages such as:

`Please enter the lead's full name.`

`Please enter a valid email address.`

`Budget must be a valid number.`

---

## 16. Create Lead

On submit:

1. Validate.
2. Show loading state.
3. Save lead.
4. Refresh the list.
5. Refresh summary counts.
6. Show success notification.
7. Close form.
8. Reset form.

Success:

**Lead created successfully.**

---

## 17. Lead Detail

Create:

`/leads/[id]`

Or use a modal/drawer if it fits the existing architecture.

Show:

### Contact

- Full Name
- Email
- Phone

### Company

- Company
- Service Required
- Budget
- Source

### Pipeline

- Status
- Lead Score

### Requirements

Full requirement text.

### AI Summary

Display:

`Not analyzed yet`

### Recommended Action

Display:

`AI analysis will be available in Phase 3.`

### Metadata

- Created At
- Updated At

---

## 18. Edit Lead

Allow editing of all editable lead fields.

Flow:

1. Open existing lead.
2. Click Edit.
3. Load current values.
4. Update fields.
5. Validate.
6. Save.
7. Update UI.
8. Show success notification.

Success:

**Lead updated successfully.**

---

## 19. Delete Lead

Require confirmation.

Dialog:

**Delete Lead?**

`Are you sure you want to delete this lead? This action cannot be undone.`

Buttons:

- Cancel
- Delete

Show loading state during delete.

Success:

**Lead deleted successfully.**

---

## 20. Database

Use Supabase PostgreSQL table:

`leads`

Columns:

```text
id                  uuid primary key
full_name           text
company             text
email               text
phone               text nullable
service_required    text
requirements        text
budget              numeric nullable
source              text nullable
status              text
lead_score          text
ai_summary          text nullable
recommended_action  text nullable
created_at          timestamptz
updated_at          timestamptz
```

Recommended defaults:

```text
status = 'New'
lead_score = 'Warm'
```

Use UUID primary key and sensible timestamp defaults.

---

## 21. Supabase Integration

Reuse the existing Supabase architecture.

Provide:

- Browser client
- Server client
- Database utilities

Never expose the Supabase service role key to the browser.

Use server-side operations where appropriate.

---

## 22. Demo / Mock Mode

If Supabase environment variables are missing:

- The Leads module must still work.
- Use realistic demo data.
- Clearly display **Demo Mode**.
- Do not pretend data is being saved to a real database.

When Supabase is configured, use the real database.

---

## 23. TypeScript Types

Create reusable types.

Example:

```ts
type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Proposal Sent"
  | "Negotiation"
  | "Won"
  | "Lost";

type LeadScore =
  | "Hot"
  | "Warm"
  | "Cold";

type Lead = {
  id: string;
  full_name: string;
  company: string;
  email: string;
  phone?: string | null;
  service_required: string;
  requirements: string;
  budget?: number | null;
  source?: string | null;
  status: LeadStatus;
  lead_score: LeadScore;
  ai_summary?: string | null;
  recommended_action?: string | null;
  created_at: string;
  updated_at: string;
};
```

Adapt to the existing codebase if needed.

---

## 24. Reusable Components

Suggested structure:

```text
components/
  leads/
    LeadTable
    LeadFilters
    LeadSearch
    LeadSummaryCards
    LeadForm
    LeadDetails
    LeadStatusBadge
    LeadScoreBadge
    DeleteLeadDialog
```

Reuse existing UI components whenever possible.

---

## 25. API / Server Architecture

Use server actions or API routes.

Suggested routes:

```text
/api/leads
/api/leads/[id]
```

Operations:

- GET
- POST
- PATCH
- DELETE

Use validation and safe error handling.

---

## 26. Loading States

Provide loading feedback for:

- Fetching leads
- Adding lead
- Editing lead
- Deleting lead
- Fetching lead details

Use skeletons, spinners, or disabled buttons.

---

## 27. Empty States

No leads:

**No leads found**

Description:

`Start building your CRM pipeline by adding your first lead.`

Button:

**Add Lead**

No filtered results:

**No matching leads**

Button:

**Clear Filters**

---

## 28. Error States

Handle:

- Database errors
- Fetch failures
- Create failures
- Update failures
- Delete failures
- Validation errors

Show user-friendly messages.

Do not expose sensitive backend details.

---

## 29. Dashboard Integration

Update Phase 1 dashboard metrics to use available lead data where practical:

- Total Leads
- Hot Leads
- Qualified Leads
- Won Leads
- Lead status distribution

Do not implement follow-up automation yet.

---

## 30. Demo Data

Create at least 10 realistic demo leads.

Use services such as:

- Website Development
- SEO
- Google Ads
- Social Media Marketing
- Branding
- Content Creation
- CRM Automation

Use a realistic mixture of:

- New
- Contacted
- Qualified
- Proposal Sent
- Negotiation
- Won
- Lost

And:

- Hot
- Warm
- Cold

---

## 31. Responsive Design

Must work on:

- Desktop
- Laptop
- Tablet
- Mobile

For small screens:

- Make table horizontally scrollable or convert rows into cards.
- Keep forms usable.
- Maintain readable spacing.
- Keep important actions accessible.

---

## 32. Accessibility

Ensure:

- Form labels exist.
- Inputs have accessible names.
- Buttons have meaningful labels.
- Keyboard navigation works.
- Dialogs are accessible.
- Status is not communicated by color alone.

---

## 33. Security

Never:

- Hard-code secrets
- Expose service role credentials
- Trust unvalidated client IDs
- Skip authentication for protected operations

Use environment variables and server-side checks.

---

## 34. Testing

Test all of the following:

### Create
Can a new lead be added?

### Read
Can leads be listed and viewed?

### Update
Can existing leads be edited?

### Delete
Can a lead be deleted after confirmation?

### Search
Does search work?

### Filters
Do filters work together?

### Sorting
Does sorting work?

### Pagination
Does pagination work?

### Validation
Are invalid forms rejected?

### Demo Mode
Does it work without Supabase credentials?

### Real Database
When Supabase is configured, are records actually saved?

### Responsive
Does the UI work on mobile?

---

## 35. Build Verification

After implementation:

- Run lint
- Run TypeScript checks
- Run production build
- Fix all critical errors
- Verify `/leads`
- Verify CRUD
- Verify search
- Verify filters
- Verify sorting
- Verify demo mode

Do not leave broken imports, type errors, or build errors.

---

## 36. Acceptance Criteria

Phase 2 is complete only when:

1. `/leads` works.
2. Leads can be listed.
3. Leads can be searched.
4. Leads can be filtered.
5. Leads can be sorted.
6. Leads can be paginated.
7. Leads can be added.
8. Leads can be viewed.
9. Leads can be edited.
10. Leads can be deleted.
11. Status can be changed.
12. Lead score can be changed.
13. Validation works.
14. Loading states work.
15. Empty states work.
16. Error states work.
17. Success notifications work.
18. Supabase integration is structured correctly.
19. Demo/mock mode works safely.
20. Phase 1 dashboard remains functional.
21. Responsive design works.
22. TypeScript checks pass.
23. Lint passes.
24. Production build succeeds.

---

## 37. Explicit Phase Boundary

DO NOT implement Phase 3.

Do not add:

- OpenAI calls
- AI Lead Analyzer
- AI-generated scores
- AI-generated summaries
- AI-generated proposals
- AI agent workflows

Use placeholders where necessary:

`AI analysis will be available in Phase 3.`

---

## 38. Antigravity Agent Instructions

Act as a senior full-stack engineer.

Before making changes:

1. Read the existing project structure.
2. Inspect the completed Phase 1 implementation.
3. Reuse existing UI components and styles.
4. Do not delete working features.
5. Do not rewrite the entire project unnecessarily.

Then implement Phase 2 step-by-step.

After implementation:

1. Run lint.
2. Run TypeScript checks.
3. Run production build.
4. Fix errors.
5. Verify `/leads`.
6. Verify CRUD.
7. Verify search and filters.
8. Verify sorting and pagination.
9. Verify demo mode.
10. Verify Supabase integration if configured.
11. Summarize files created/modified.

Do NOT automatically continue to Phase 3.

---

# START PHASE 2 NOW

Inspect the current Phase 1 codebase first.

Then implement **PHASE 2 — CORE CRM / LEAD MANAGEMENT** completely.

Preserve all existing functionality.

Finish Phase 2, test it, and stop.
