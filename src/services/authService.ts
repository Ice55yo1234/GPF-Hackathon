import { INITIAL_PERSONAL_PLAN } from '../data/gpfConstants.ts';
import {
  storageRepository,
  type IStorageRepository,
  type PdpaExportBundle,
} from './storageRepository.ts';
import type {
  AuthenticatedSession,
  PersonalPlanData,
  StoredUserAccount,
} from '../types/lifeshift';

export const PDPA_CONSENT_VERSION = '1.0';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

/**
 * Hashes `saltHex + ':' + password` using Web Crypto API SHA-256.
 * Plaintext passwords are never stored in memory or persistence.
 */
export async function hashPasswordSha256(
  password: string,
  saltHex: string
): Promise<string> {
  const payload = `${saltHex}:${password}`;
  const encoded = new TextEncoder().encode(payload);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  session?: AuthenticatedSession;
  plan?: PersonalPlanData;
}

export async function registerUserAccount(
  params: {
    fullName: string;
    email: string;
    password: string;
    pdpaConsent: boolean;
    initialPlan: PersonalPlanData;
  },
  repo: IStorageRepository = storageRepository
): Promise<AuthActionResult> {
  const fullName = params.fullName.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!fullName) {
    return { ok: false, error: 'กรุณาระบุชื่อ-นามสกุลของคุณ' };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' };
  }
  if (!password || password.length < 6) {
    return { ok: false, error: 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร' };
  }
  if (!params.pdpaConsent) {
    return {
      ok: false,
      error: 'กรุณายืนยันความยินยอมในการจัดเก็บข้อมูลส่วนบุคคลตามหลัก PDPA ก่อนสร้างบัญชี',
    };
  }

  const existing = await repo.findAccountByEmail(email);
  if (existing) {
    return {
      ok: false,
      error: 'อีเมลนี้มีบัญชีผู้ใช้งานอยู่แล้ว กรุณาเลือกเข้าสู่ระบบ',
    };
  }

  const saltHex = generateSaltHex(16);
  const hashHex = await hashPasswordSha256(password, saltHex);
  const nowIso = new Date().toISOString();
  const userId = globalThis.crypto.randomUUID();

  const newAccount: StoredUserAccount = {
    userId,
    fullName,
    email,
    passwordSaltHex: saltHex,
    passwordHashHex: hashHex,
    pdpaConsented: true,
    pdpaConsentedAt: nowIso,
    pdpaConsentVersion: PDPA_CONSENT_VERSION,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const personalPlan: PersonalPlanData = {
    ...params.initialPlan,
    fullName,
    email,
  };

  await repo.saveAccount(newAccount);
  await repo.savePlan(userId, personalPlan);

  const session: AuthenticatedSession = {
    userId,
    email,
    fullName,
    signedInAt: nowIso,
  };
  await repo.setActiveSession(session);

  return { ok: true, session, plan: personalPlan };
}

export async function loginUserAccount(
  params: { email: string; password: string },
  repo: IStorageRepository = storageRepository
): Promise<AuthActionResult> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!email || !password) {
    return { ok: false, error: 'กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน' };
  }

  const account = await repo.findAccountByEmail(email);
  if (!account) {
    return { ok: false, error: 'ไม่พบบัญชีที่ใช้อีเมลนี้ หรือรหัสผ่านไม่ถูกต้อง' };
  }

  const computedHash = await hashPasswordSha256(password, account.passwordSaltHex);
  if (!timingSafeEqualHex(computedHash, account.passwordHashHex)) {
    return { ok: false, error: 'ไม่พบบัญชีที่ใช้อีเมลนี้ หรือรหัสผ่านไม่ถูกต้อง' };
  }

  const savedPlan =
    (await repo.getPlan(account.userId)) ?? {
      ...INITIAL_PERSONAL_PLAN,
      fullName: account.fullName,
      email: account.email,
    };

  const session: AuthenticatedSession = {
    userId: account.userId,
    email: account.email,
    fullName: account.fullName,
    signedInAt: new Date().toISOString(),
  };
  await repo.setActiveSession(session);

  return { ok: true, session, plan: savedPlan };
}

export async function restoreSessionWithPlan(
  repo: IStorageRepository = storageRepository
): Promise<{ session: AuthenticatedSession; plan: PersonalPlanData } | null> {
  const session = await repo.getActiveSession();
  if (!session) return null;
  const plan =
    (await repo.getPlan(session.userId)) ?? {
      ...INITIAL_PERSONAL_PLAN,
      fullName: session.fullName,
      email: session.email,
    };
  return { session, plan };
}

export async function persistUserPlan(
  userId: string,
  plan: PersonalPlanData,
  repo: IStorageRepository = storageRepository
): Promise<void> {
  await repo.savePlan(userId, plan);
}

export async function logoutCurrentUser(
  repo: IStorageRepository = storageRepository
): Promise<void> {
  await repo.clearActiveSession();
}

export async function exportUserPdpaJson(
  userId: string,
  repo: IStorageRepository = storageRepository
): Promise<PdpaExportBundle | null> {
  return repo.exportPdpaBundle(userId);
}

export async function deleteUserAccountPermanently(
  userId: string,
  repo: IStorageRepository = storageRepository
): Promise<void> {
  await repo.deleteAccountAndData(userId);
}
