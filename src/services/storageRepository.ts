import { INITIAL_PERSONAL_PLAN } from '../data/gpfConstants.ts';
import {
  fetchMemberPlan,
  supabase,
  upsertMemberPlan,
} from '../lib/supabase.ts';
import type {
  AuthenticatedSession,
  InvestmentPlanId,
  PersonalPlanData,
  StoredUserAccount,
} from '../types/lifeshift';

export interface PdpaExportBundle {
  schemaVersion: string;
  exportedAt: string;
  platform: string;
  account: {
    userId: string;
    fullName: string;
    email: string;
    pdpaConsented: boolean;
    pdpaConsentVersion: string;
    pdpaConsentedAt: string;
    createdAt: string;
    updatedAt: string;
  };
  personalFinancialPlan: PersonalPlanData;
  prohibitedFieldsCollected: string[];
}

export interface IStorageRepository {
  readonly providerName: 'LocalEncryptedRepository' | 'SupabaseRepository';
  findAccountByEmail(email: string): Promise<StoredUserAccount | null>;
  findAccountById(userId: string): Promise<StoredUserAccount | null>;
  saveAccount(account: StoredUserAccount): Promise<void>;
  getPlan(userId: string): Promise<PersonalPlanData | null>;
  savePlan(userId: string, plan: PersonalPlanData): Promise<void>;
  getActiveSession(): Promise<AuthenticatedSession | null>;
  setActiveSession(session: AuthenticatedSession): Promise<void>;
  clearActiveSession(): Promise<void>;
  exportPdpaBundle(userId: string): Promise<PdpaExportBundle | null>;
  deleteAccountAndData(userId: string): Promise<void>;
}

interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

class MemoryKeyValueStore implements KeyValueStore {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

const fallbackMemoryStore = new MemoryKeyValueStore();

function getStorageBackend(): KeyValueStore {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return fallbackMemoryStore;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

const ACCOUNTS_STORAGE_KEY = 'lifeshift_prod_accounts_v1';
const ENCRYPTED_PLANS_PREFIX = 'lifeshift_prod_enc_plan_v1:';
const SESSION_STORAGE_KEY = 'lifeshift_prod_session_v1';
const DEVICE_VAULT_KEY_STORAGE = 'lifeshift_prod_vault_key_v1';

/**
 * Phase 1 Active Storage Engine: LocalEncryptedRepository
 * Encrypts personal financial plans at rest using Web Crypto API AES-GCM (256-bit)
 * so GitHub Pages deployments operate 100% live with zero external server downtime.
 */
export class LocalEncryptedRepository implements IStorageRepository {
  public readonly providerName = 'LocalEncryptedRepository' as const;
  private store: KeyValueStore;
  private cachedCryptoKey: CryptoKey | null = null;

  constructor(customStore?: KeyValueStore) {
    this.store = customStore ?? getStorageBackend();
  }

  private async getVaultKey(): Promise<CryptoKey> {
    if (this.cachedCryptoKey) return this.cachedCryptoKey;

    const existingB64 = this.store.getItem(DEVICE_VAULT_KEY_STORAGE);
    let rawKeyBytes: Uint8Array;

    if (existingB64) {
      rawKeyBytes = base64ToBytes(existingB64);
    } else {
      rawKeyBytes = new Uint8Array(32);
      globalThis.crypto.getRandomValues(rawKeyBytes);
      this.store.setItem(DEVICE_VAULT_KEY_STORAGE, bytesToBase64(rawKeyBytes));
    }

    this.cachedCryptoKey = await globalThis.crypto.subtle.importKey(
      'raw',
      rawKeyBytes as BufferSource,
      { name: 'AES-GCM' },
      false,
      ['encrypt', 'decrypt']
    );
    return this.cachedCryptoKey;
  }

  private async encryptPayload(data: unknown): Promise<string> {
    const key = await this.getVaultKey();
    const iv = new Uint8Array(12);
    globalThis.crypto.getRandomValues(iv);
    const encoded = new TextEncoder().encode(JSON.stringify(data));
    const cipherBuf = await globalThis.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoded
    );
    return JSON.stringify({
      alg: 'AES-256-GCM',
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipherBuf)),
    });
  }

  private async decryptPayload<T>(serialized: string): Promise<T | null> {
    try {
      const parsed = JSON.parse(serialized) as { iv: string; ct: string };
      const key = await this.getVaultKey();
      const iv = base64ToBytes(parsed.iv);
      const ct = base64ToBytes(parsed.ct);
      const plainBuf = await globalThis.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as BufferSource },
        key,
        ct as BufferSource
      );
      const jsonText = new TextDecoder().decode(plainBuf);
      return JSON.parse(jsonText) as T;
    } catch {
      return null;
    }
  }

  private readAllAccounts(): Record<string, StoredUserAccount> {
    try {
      const raw = this.store.getItem(ACCOUNTS_STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw) as Record<string, StoredUserAccount>;
    } catch {
      return {};
    }
  }

  private writeAllAccounts(accounts: Record<string, StoredUserAccount>): void {
    this.store.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  }

  async findAccountByEmail(email: string): Promise<StoredUserAccount | null> {
    const normalized = email.trim().toLowerCase();
    const accounts = this.readAllAccounts();
    const match = Object.values(accounts).find(
      (acc) => acc.email.toLowerCase() === normalized
    );
    return match ?? null;
  }

  async findAccountById(userId: string): Promise<StoredUserAccount | null> {
    const accounts = this.readAllAccounts();
    return accounts[userId] ?? null;
  }

  async saveAccount(account: StoredUserAccount): Promise<void> {
    const accounts = this.readAllAccounts();
    accounts[account.userId] = {
      ...account,
      email: account.email.trim().toLowerCase(),
    };
    this.writeAllAccounts(accounts);
  }

  async getPlan(userId: string): Promise<PersonalPlanData | null> {
    const raw = this.store.getItem(`${ENCRYPTED_PLANS_PREFIX}${userId}`);
    if (!raw) return null;
    return this.decryptPayload<PersonalPlanData>(raw);
  }

  async savePlan(userId: string, plan: PersonalPlanData): Promise<void> {
    const encrypted = await this.encryptPayload(plan);
    this.store.setItem(`${ENCRYPTED_PLANS_PREFIX}${userId}`, encrypted);

    const accounts = this.readAllAccounts();
    if (accounts[userId]) {
      accounts[userId] = {
        ...accounts[userId],
        fullName: plan.fullName || accounts[userId].fullName,
        updatedAt: new Date().toISOString(),
      };
      this.writeAllAccounts(accounts);
    }
  }

  async getActiveSession(): Promise<AuthenticatedSession | null> {
    try {
      const raw = this.store.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw) as AuthenticatedSession;
      const account = await this.findAccountById(session.userId);
      if (!account) {
        this.store.removeItem(SESSION_STORAGE_KEY);
        return null;
      }
      return session;
    } catch {
      return null;
    }
  }

  async setActiveSession(session: AuthenticatedSession): Promise<void> {
    this.store.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }

  async clearActiveSession(): Promise<void> {
    this.store.removeItem(SESSION_STORAGE_KEY);
  }

  async exportPdpaBundle(userId: string): Promise<PdpaExportBundle | null> {
    const account = await this.findAccountById(userId);
    if (!account) return null;
    const plan =
      (await this.getPlan(userId)) ?? {
        ...INITIAL_PERSONAL_PLAN,
        fullName: account.fullName,
        email: account.email,
      };

    return {
      schemaVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      platform: 'LIFE//SHIFT (GPF024A - หมวกฟาง)',
      account: {
        userId: account.userId,
        fullName: account.fullName,
        email: account.email,
        pdpaConsented: account.pdpaConsented,
        pdpaConsentVersion: account.pdpaConsentVersion,
        pdpaConsentedAt: account.pdpaConsentedAt,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt,
      },
      personalFinancialPlan: plan,
      prohibitedFieldsCollected: [],
    };
  }

  async deleteAccountAndData(userId: string): Promise<void> {
    const accounts = this.readAllAccounts();
    delete accounts[userId];
    this.writeAllAccounts(accounts);
    this.store.removeItem(`${ENCRYPTED_PLANS_PREFIX}${userId}`);

    const session = await this.getActiveSession();
    if (session?.userId === userId) {
      await this.clearActiveSession();
    }
  }
}

/**
 * Phase 2 Cloud Storage Adapter: SupabaseRepository
 * Connects to Supabase PostgreSQL (`public.member_plans`) with Row Level Security (RLS).
 * Scaffolded cleanly behind `IStorageRepository` so cloud migration requires zero UI changes.
 */
export class SupabaseRepository implements IStorageRepository {
  public readonly providerName = 'SupabaseRepository' as const;

  async findAccountByEmail(_email: string): Promise<StoredUserAccount | null> {
    return null; // Managed server-side by Supabase GoTrue Auth in Phase 2
  }

  async findAccountById(userId: string): Promise<StoredUserAccount | null> {
    if (!supabase) return null;
    const { data } = await supabase.auth.getUser();
    if (!data.user || data.user.id !== userId) return null;
    return {
      userId: data.user.id,
      fullName: (data.user.user_metadata?.full_name as string) ?? '',
      email: data.user.email ?? '',
      passwordSaltHex: '',
      passwordHashHex: '',
      pdpaConsented: true,
      pdpaConsentedAt: data.user.created_at,
      pdpaConsentVersion: '1.0',
      createdAt: data.user.created_at,
      updatedAt: data.user.updated_at ?? data.user.created_at,
    };
  }

  async saveAccount(_account: StoredUserAccount): Promise<void> {
    // Handled via supabase.auth.signUp in Phase 2 cloud mode
  }

  async getPlan(userId: string): Promise<PersonalPlanData | null> {
    const { data } = await fetchMemberPlan(userId);
    if (!data) return null;
    const validPlan: InvestmentPlanId =
      data.selected_plan === 'money_market' ||
      data.selected_plan === 'fixed_income' ||
      data.selected_plan === 'lifepath' ||
      data.selected_plan === 'equity'
        ? data.selected_plan
        : 'lifepath';

    return {
      fullName: data.full_name,
      email: '',
      age: Number(data.age),
      yearsOfService: Number(data.years_of_service ?? Math.max(1, Number(data.age) - 25)),
      salary: Number(data.salary),
      monthlyExpense: Number(data.monthly_expense),
      coopDebtRate: Number(data.coop_debt_rate),
      currentGpfBalance: Number(data.current_gpf_balance),
      extraSavingPct: Number(data.extra_saving_pct),
      selectedPlan: validPlan,
      targetRetirementIncome: Number(data.target_retirement_income),
      includeGovPensionEstimate: true,
      includeCompensation2Pct: true,
    };
  }

  async savePlan(userId: string, plan: PersonalPlanData): Promise<void> {
    await upsertMemberPlan({
      user_id: userId,
      full_name: plan.fullName,
      age: plan.age,
      years_of_service: plan.yearsOfService,
      salary: plan.salary,
      monthly_expense: plan.monthlyExpense,
      coop_debt_rate: plan.coopDebtRate,
      current_gpf_balance: plan.currentGpfBalance,
      extra_saving_pct: plan.extraSavingPct,
      selected_plan: plan.selectedPlan,
      target_retirement_income: plan.targetRetirementIncome,
    });
  }

  async getActiveSession(): Promise<AuthenticatedSession | null> {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    return {
      userId: user.id,
      email: user.email ?? '',
      fullName: (user.user_metadata?.full_name as string) ?? '',
      signedInAt: new Date().toISOString(),
    };
  }

  async setActiveSession(_session: AuthenticatedSession): Promise<void> {
    // Managed by Supabase session tokens
  }

  async clearActiveSession(): Promise<void> {
    if (supabase) {
      await supabase.auth.signOut();
    }
  }

  async exportPdpaBundle(userId: string): Promise<PdpaExportBundle | null> {
    const account = await this.findAccountById(userId);
    const plan = await this.getPlan(userId);
    if (!account || !plan) return null;
    return {
      schemaVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      platform: 'LIFE//SHIFT Cloud (GPF024A - หมวกฟาง)',
      account: {
        userId: account.userId,
        fullName: account.fullName,
        email: account.email,
        pdpaConsented: true,
        pdpaConsentVersion: '1.0',
        pdpaConsentedAt: account.pdpaConsentedAt,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt,
      },
      personalFinancialPlan: { ...plan, email: account.email },
      prohibitedFieldsCollected: [],
    };
  }

  async deleteAccountAndData(userId: string): Promise<void> {
    if (supabase) {
      await supabase.from('member_plans').delete().eq('user_id', userId);
      await supabase.auth.signOut();
    }
  }
}

export const storageRepository: IStorageRepository = new LocalEncryptedRepository();
