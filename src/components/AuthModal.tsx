import React, { useEffect, useState } from 'react';
import {
  Mail,
  UserPlus,
  Lock,
  AlertCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  loginUserAccount,
  registerUserAccount,
} from '../services/authService';
import type {
  AuthenticatedSession,
  PersonalPlanData,
} from '../types/lifeshift';

interface AuthModalProps {
  isOpen: boolean;
  initialView?: 'signin' | 'signup';
  currentPlanDraft: PersonalPlanData;
  onClose: () => void;
  onAuthenticated: (
    session: AuthenticatedSession,
    plan: PersonalPlanData,
    isNewRegistration: boolean
  ) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialView = 'signin',
  currentPlanDraft,
  onClose,
  onAuthenticated,
}) => {
  const [view, setView] = useState<'signin' | 'signup'>(initialView);
  const [fullName, setFullName] = useState(currentPlanDraft.fullName || '');
  const [email, setEmail] = useState(currentPlanDraft.email || '');
  const [password, setPassword] = useState('');
  const [pdpaConsent, setPdpaConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setView(initialView);
      setErrorMsg(null);
      setPassword('');
    }
  }, [isOpen, initialView]);

  if (!isOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const result = await loginUserAccount({ email, password });
      if (!result.ok || !result.session || !result.plan) {
        setErrorMsg(result.error ?? 'ไม่สามารถเข้าสู่ระบบได้');
        return;
      }
      onAuthenticated(result.session, result.plan, false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const result = await registerUserAccount({
        fullName,
        email,
        password,
        pdpaConsent,
        initialPlan: currentPlanDraft,
      });

      if (!result.ok || !result.session || !result.plan) {
        setErrorMsg(result.error ?? 'ไม่สามารถลงทะเบียนได้');
        return;
      }

      onAuthenticated(result.session, result.plan, true);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-modal-heading">
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <div id="auth-modal-heading" style={{ fontWeight: 700, fontSize: '1.15rem' }}>
              {view === 'signup'
                ? 'สมัครสมาชิกเพื่อจัดเก็บแผนการเงินส่วนตัว'
                : 'เข้าสู่ระบบสมาชิก LIFE//SHIFT'}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'rgba(255, 255, 255, 0.85)', marginTop: 2 }}>
              เข้ารหัสรหัสผ่านด้วย SHA-256 และคุ้มครองข้อมูลตามมาตรฐาน PDPA
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            style={{
              background: 'rgba(255,255,255,0.14)',
              border: 'none',
              color: '#ffffff',
              borderRadius: 10,
              padding: 7,
              cursor: 'pointer',
              display: 'flex',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Tab Switch */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                background: 'var(--ice-gray)',
                padding: 4,
                borderRadius: 12,
                border: '1px solid var(--border)',
                gap: 4,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setView('signin');
                  setErrorMsg(null);
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: 9,
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: view === 'signin' ? 'var(--royal-blue)' : 'transparent',
                  color: view === 'signin' ? 'var(--white)' : 'var(--text-secondary)',
                }}
              >
                เข้าสู่ระบบ
              </button>
              <button
                type="button"
                onClick={() => {
                  setView('signup');
                  setErrorMsg(null);
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: 9,
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: view === 'signup' ? 'var(--royal-blue)' : 'transparent',
                  color: view === 'signup' ? 'var(--white)' : 'var(--text-secondary)',
                }}
              >
                สมัครสมาชิกใหม่
              </button>
            </div>

            {errorMsg && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--danger-bg)',
                  border: '1px solid var(--danger-border)',
                  color: 'var(--danger)',
                  fontSize: '0.92rem',
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={view === 'signin' ? handleSignIn : handleSignUp}>
              {view === 'signup' && (
                <div className="input-block" style={{ marginBottom: 16 }}>
                  <label className="input-label" htmlFor="auth-fullname" style={{ display: 'block', marginBottom: 6 }}>
                    ชื่อ-นามสกุล
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    className="text-input"
                    placeholder="ระบุชื่อ-นามสกุลจริงของคุณ"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="input-block" style={{ marginBottom: 16 }}>
                <label className="input-label" htmlFor="auth-email" style={{ display: 'block', marginBottom: 6 }}>
                  อีเมลผู้ใช้งาน
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="text-input"
                  placeholder="name@agency.go.th"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="input-block" style={{ marginBottom: 18 }}>
                <label className="input-label" htmlFor="auth-password" style={{ display: 'block', marginBottom: 6 }}>
                  รหัสผ่าน
                </label>
                <input
                  id="auth-password"
                  type="password"
                  className="text-input"
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={view === 'signin' ? 'current-password' : 'new-password'}
                  required
                />
              </div>

              {view === 'signup' && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '13px 14px',
                    borderRadius: 12,
                    background: 'var(--ice-gray)',
                    border: '1px solid var(--border)',
                    marginBottom: 18,
                    fontSize: '0.88rem',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={pdpaConsent}
                    onChange={(e) => setPdpaConsent(e.target.checked)}
                    style={{ marginTop: 4, width: 17, height: 17, accentColor: 'var(--royal-blue)' }}
                  />
                  <span>
                    ข้าพเจ้ายินยอมให้จัดเก็บเฉพาะข้อมูลที่จำเป็นต่อการคำนวณแผนการเงินส่วนบุคคลตามหลัก{' '}
                    <strong style={{ color: 'var(--charcoal)' }}>PDPA</strong>{' '}
                    (ระบบไม่ขอเลขประจำตัวประชาชน 13 หลัก เลขบัญชีธนาคาร หรือรหัสผ่านแอป My GPF และสามารถส่งออกหรือลบบัญชีถาวรได้ทุกเมื่อ)
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-royal"
                style={{ width: '100%' }}
              >
                {view === 'signin' ? <Mail size={18} /> : <UserPlus size={18} />}
                <span>
                  {submitting
                    ? 'กำลังตรวจสอบและเข้ารหัส...'
                    : view === 'signin'
                    ? 'เข้าสู่ระบบเพื่อโหลดแผนของฉัน'
                    : 'ยืนยันสมัครสมาชิกและบันทึกแผน'}
                </span>
              </button>
            </form>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
                justifyContent: 'center',
              }}
            >
              <Lock size={14} color="#059669" />
              <ShieldCheck size={15} color="#0B4F9F" />
              <span>รหัสผ่านผ่านการแฮชด้วย Web Crypto SHA-256 และข้อมูลแผนเข้ารหัส AES-256-GCM</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
