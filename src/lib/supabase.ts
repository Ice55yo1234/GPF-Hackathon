import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { InvestmentPlanId } from '../types/lifeshift';

const metaEnv =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const supabaseUrl = metaEnv.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured: boolean =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  supabaseUrl.startsWith('http');

/**
 * Real Supabase client when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are provided.
 * Gracefully falls back to `null` when env vars are missing so Guest Mode never crashes.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export interface MemberPlanRow {
  user_id: string;
  full_name: string;
  age: number;
  years_of_service?: number;
  salary: number;
  monthly_expense: number;
  coop_debt_rate: number;
  current_gpf_balance: number;
  extra_saving_pct: number;
  selected_plan: InvestmentPlanId;
  target_retirement_income: number;
  updated_at?: string;
}

export async function fetchMemberPlan(userId: string): Promise<{
  data: MemberPlanRow | null;
  error: string | null;
}> {
  if (!supabase) {
    return { data: null, error: 'ยังไม่ได้ตั้งค่าการเชื่อมต่อฐานข้อมูล Supabase' };
  }

  const { data, error } = await supabase
    .from('member_plans')
    .select(
      'user_id, full_name, age, salary, monthly_expense, coop_debt_rate, current_gpf_balance, extra_saving_pct, selected_plan, target_retirement_income'
    )
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data as MemberPlanRow | null) ?? null, error: null };
}

export async function upsertMemberPlan(row: MemberPlanRow): Promise<{
  error: string | null;
}> {
  if (!supabase) {
    return { error: 'ยังไม่ได้ตั้งค่าการเชื่อมต่อฐานข้อมูล Supabase' };
  }

  const { error } = await supabase.from('member_plans').upsert(
    {
      ...row,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  return { error: error ? error.message : null };
}
