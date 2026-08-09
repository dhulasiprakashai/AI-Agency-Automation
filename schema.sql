-- SQL Schema for AI Agency Automation System

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Table: profiles
create table if not exists public.profiles (
    id uuid primary key, -- References auth.users(id)
    full_name text not null,
    email text not null,
    role text not null check (role in ('Admin', 'Manager', 'Staff')),
    avatar_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: leads
create table if not exists public.leads (
    id uuid primary key default gen_random_uuid(),
    full_name text not null,
    company text,
    email text not null,
    phone text,
    service_required text not null,
    requirements text,
    budget numeric,
    source text,
    status text not null default 'New' check (status in ('New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won', 'Lost')),
    lead_score text check (lead_score in ('Hot', 'Warm', 'Cold', null)),
    ai_summary text,
    recommended_action text,
    
    -- Phase 3 AI Analysis fields
    ai_lead_score text check (ai_lead_score in ('Hot', 'Warm', 'Cold', null)),
    ai_customer_intent text check (ai_customer_intent in ('High', 'Medium', 'Low', null)),
    ai_estimated_value text,
    ai_recommended_service text,
    ai_recommended_action text,
    ai_risk_notes text,
    ai_priority text check (ai_priority in ('High', 'Medium', 'Low', null)),
    ai_analyzed_at timestamp with time zone,
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: proposals
create table if not exists public.proposals (
    id uuid primary key default gen_random_uuid(),
    lead_id uuid references public.leads(id) on delete cascade not null,
    title text not null,
    content text not null,
    status text not null default 'Draft' check (status in ('Draft', 'Ready', 'Sent', 'Accepted', 'Rejected')),
    
    -- Phase 3 AI Proposal fields
    ai_generated boolean default false not null,
    ai_model text,
    generated_at timestamp with time zone,
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: followups
create table if not exists public.followups (
    id uuid primary key default gen_random_uuid(),
    lead_id uuid references public.leads(id) on delete cascade not null,
    type text not null check (type in ('Email', 'Call', 'WhatsApp', 'Meeting', 'Proposal Follow-up', 'General Reminder')),
    due_date timestamp with time zone not null,
    status text not null default 'Pending' check (status in ('Pending', 'Completed', 'Skipped', 'Overdue')),
    priority text not null default 'Medium' check (priority in ('High', 'Medium', 'Low')),
    notes text,
    created_by uuid references public.profiles(id) on delete set null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: automations
create table if not exists public.automations (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    description text,
    status text not null default 'Active' check (status in ('Active', 'Paused', 'Draft', 'Error')),
    trigger_type text not null,
    conditions_json jsonb,
    actions_json jsonb,
    requires_approval boolean default false not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: automation_runs
create table if not exists public.automation_runs (
    id uuid primary key default gen_random_uuid(),
    automation_id uuid references public.automations(id) on delete cascade not null,
    trigger_type text not null,
    entity_type text not null,
    entity_id uuid not null,
    status text not null check (status in ('Running', 'Success', 'Partial', 'Failed', 'Cancelled')),
    started_at timestamp with time zone default timezone('utc'::text, now()) not null,
    completed_at timestamp with time zone,
    duration_ms integer,
    steps_completed integer default 0 not null,
    steps_failed integer default 0 not null,
    output_summary text not null,
    error_message text,
    retry_count integer default 0 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: automation_steps
create table if not exists public.automation_steps (
    id uuid primary key default gen_random_uuid(),
    run_id uuid references public.automation_runs(id) on delete cascade not null,
    step_order integer not null,
    action_type text not null,
    status text not null check (status in ('Success', 'Failed', 'Pending', 'Skipped', 'Retrying')),
    started_at timestamp with time zone default timezone('utc'::text, now()) not null,
    completed_at timestamp with time zone,
    input_summary text,
    output_summary text,
    error_message text,
    retry_count integer default 0 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: notifications
create table if not exists public.notifications (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.profiles(id) on delete cascade,
    type text not null check (type in ('Lead', 'Proposal', 'Follow-up', 'Automation', 'System')),
    title text not null,
    message text not null,
    entity_type text,
    entity_id uuid,
    read boolean default false not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: webhook_events
create table if not exists public.webhook_events (
    id uuid primary key default gen_random_uuid(),
    source text not null,
    event_type text not null,
    external_event_id text not null,
    payload_json jsonb not null,
    status text not null check (status in ('Pending', 'Processed', 'Failed', 'Duplicate')),
    processed_at timestamp with time zone,
    error_message text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.proposals enable row level security;
alter table public.followups enable row level security;
alter table public.automations enable row level security;
alter table public.automation_runs enable row level security;
alter table public.automation_steps enable row level security;
alter table public.notifications enable row level security;
alter table public.webhook_events enable row level security;

-- Policies: public.profiles
create policy "Allow authenticated users to read all profiles" on public.profiles
    for select to authenticated using (true);

create policy "Allow users to update their own profile" on public.profiles
    for update to authenticated using (auth.uid() = id);

-- Policies: public.leads
create policy "Allow authenticated users to select leads" on public.leads
    for select to authenticated using (true);

create policy "Allow anyone to insert leads" on public.leads
    for insert with check (true);

create policy "Allow authenticated users to update leads" on public.leads
    for update to authenticated using (true);

create policy "Allow authenticated users to delete leads" on public.leads
    for delete to authenticated using (true);

-- Policies: public.proposals
create policy "Allow authenticated users to select proposals" on public.proposals
    for select to authenticated using (true);

create policy "Allow authenticated users to insert proposals" on public.proposals
    for insert to authenticated with check (true);

create policy "Allow authenticated users to update proposals" on public.proposals
    for update to authenticated using (true);

create policy "Allow authenticated users to delete proposals" on public.proposals
    for delete to authenticated using (true);

-- Policies: public.followups
create policy "Allow authenticated users to select followups" on public.followups
    for select to authenticated using (true);

create policy "Allow authenticated users to insert followups" on public.followups
    for insert to authenticated with check (true);

create policy "Allow authenticated users to update followups" on public.followups
    for update to authenticated using (true);

create policy "Allow authenticated users to delete followups" on public.followups
    for delete to authenticated using (true);

-- Policies: public.automations
create policy "Allow authenticated users to select automations" on public.automations
    for select to authenticated using (true);

create policy "Allow authenticated users to manage automations" on public.automations
    for all to authenticated using (true);

-- Policies: public.automation_runs
create policy "Allow authenticated users to select automation_runs" on public.automation_runs
    for select to authenticated using (true);

create policy "Allow authenticated users to insert automation_runs" on public.automation_runs
    for insert to authenticated with check (true);

-- Policies: public.automation_steps
create policy "Allow authenticated users to select automation_steps" on public.automation_steps
    for select to authenticated using (true);

-- Policies: public.notifications
create policy "Allow authenticated users to select notifications" on public.notifications
    for select to authenticated using (true);

create policy "Allow authenticated users to update notifications" on public.notifications
    for update to authenticated using (true);

-- Policies: public.webhook_events
create policy "Allow anyone to insert webhook_events" on public.webhook_events
    for insert with check (true);

create policy "Allow authenticated users to select webhook_events" on public.webhook_events
    for select to authenticated using (true);

-- Create updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

-- Apply triggers
create trigger set_leads_updated_at
    before update on public.leads
    for each row execute function public.handle_updated_at();

create trigger set_proposals_updated_at
    before update on public.proposals
    for each row execute function public.handle_updated_at();

create trigger set_followups_updated_at
    before update on public.followups
    for each row execute function public.handle_updated_at();

create trigger set_automations_updated_at
    before update on public.automations
    for each row execute function public.handle_updated_at();
