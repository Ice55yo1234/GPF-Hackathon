-- LIFE//SHIFT (Team GPF024A — หมวกฟาง)
-- Run this SQL in the Supabase SQL Editor to create `public.member_plans` with Row Level Security.

create table if not exists public.member_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  age integer not null default 35 check (age between 18 and 75),
  years_of_service integer not null default 10 check (years_of_service between 0 and 50),
  salary numeric not null default 35000 check (salary >= 0),
  monthly_expense numeric not null default 16500 check (monthly_expense >= 0),
  coop_debt_rate numeric not null default 5.5 check (coop_debt_rate >= 0 and coop_debt_rate <= 30),
  current_gpf_balance numeric not null default 210000 check (current_gpf_balance >= 0),
  extra_saving_pct numeric not null default 0 check (extra_saving_pct >= 0 and extra_saving_pct <= 27),
  selected_plan text not null default 'lifepath',
  target_retirement_income numeric not null default 30000 check (target_retirement_income >= 0),
  updated_at timestamptz not null default now()
);

alter table public.member_plans enable row level security;

create policy "Users can view their own member_plans"
  on public.member_plans for select
  using (auth.uid() = user_id);

create policy "Users can insert their own member_plans"
  on public.member_plans for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own member_plans"
  on public.member_plans for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own member_plans"
  on public.member_plans for delete
  using (auth.uid() = user_id);
