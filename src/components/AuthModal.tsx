import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Mail,
  UserPlus,
  ArrowLeft,
  Lock,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  isSupabaseConfigured,
  supabase,
  upsertMemberPlan,
  type MemberPlanRow,
} from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  initialView?: 'signin' | 'signup';
  draftPlanWithoutUserId: Omit<MemberPlanRow, 'user_id'>;
  onClose: () => void;
  onAuthSuccess: (messageTitle: string, messageDesc?: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialView = 'signin',
  draftPlanWithoutUserId,
  onClose,
  onAuthSuccess,
}) => {
  const [view, setView] = useState<'signin' | 'signup' | 'thaid'>(initialView);
  const [fullName, setFullName] = useState(draftPlanWithoutUserId.full_name || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setView(initialView);
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [isOpen, initialView]);

  if (!isOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY ในไฟล์ .env คุณยังสามารถใช้งานโหมดทดลองได้ครบทุกฟังก์ชันโดยไม่สะดุด'
      );
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(
          error.message.includes('Invalid login')
            ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง'
            : error.message
        );
        return;
      }

      onAuthSuccess('เข้าสู่ระบบสำเร็จ', 'ซิงก์ข้อมูลแผนการเงินของคุณจากฐานข้อมูลเรียบร้อยแล้ว');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY ในไฟล์ .env กรุณาเพิ่มค่าเชื่อมต่อ Supabase เพื่อเปิดระบบสมาชิกจริง'
      );
      return;
    }

    if (!fullName.trim()) {
      setErrorMsg('กรุณาระบุชื่อ-นามสกุลสำหรับแสดงบนแผนการเงินของคุณ');
      return;
    }
    if (!email.trim() || password.length < 6) {
      setErrorMsg('กรุณากรอกอีเมลที่ถูกต้องและตั้งรหัสผ่านอย่างน้อย 6 ตัวอักษร');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.user && data.session) {
        await upsertMemberPlan({
          user_id: data.user.id,
          ...draftPlanWithoutUserId,
          full_name: fullName.trim(),
        });
        onAuthSuccess(
          `ยินดีต้อนรับคุณ ${fullName.trim()}`,
          'สร้างบัญชีและบันทึกแผนการเงินเริ่มต้นลงฐานข้อมูลเรียบร้อยแล้ว'
        );
        onClose();
        return;
      }

      setInfoMsg(
        'ลงทะเบียนสำเร็จ กรุณาตรวจสอบอีเมลของคุณเพื่อกดยืนยันบัญชี จากนั้นกลับมาเข้าสู่ระบบเพื่อบันทึกแผนการเงิน'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-dialog-title">
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <div id="auth-dialog-title" style={{ fontWeight: 700, fontSize: 18 }}>
              {view === 'thaid'
                ? 'ตัวอย่างการเชื่อมต่อมาตรฐาน ThaID'
                : view === 'signup'
                ? 'สมัครสมาชิกเพื่อบันทึกแผนส่วนตัว'
                : 'เข้าสู่ระบบสมาชิก LIFE//SHIFT'}
            </div>
            <div style={{ fontSize: 13.5, color: 'rgba(234, 240, 246, 0.84)', marginTop: 2 }}>
              {view === 'thaid'
                ? 'อธิบายขอบเขตข้อมูลแบบอ่านอย่างเดียวและการขอความยินยอม'
                : 'จัดเก็บและเรียกดูแผนการเงินของคุณได้ทุกอุปกรณ์อย่างปลอดภัย'}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            style={{
              background: 'rgba(255,255,255,0.12)',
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
          {view === 'thaid' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: 14,
                  background: 'var(--soft-gold-light)',
                  border: '1px solid var(--soft-gold-border)',
                  fontSize: 15,
                  color: '#5c4316',
                }}
              >
                <strong>คำชี้แจงความโปร่งใส:</strong> หน้าต่างนี้แสดงแนวทางการเชื่อมต่อระบบยืนยันตัวตนภาครัฐตามมาตรฐานสากล
                ระบบจะ<strong>ไม่ขอเลขประจำตัวประชาชน 13 หลัก</strong> ไม่เก็บรหัสผ่าน ThaID และไม่ปลอมแปลงผลการยืนยันตัวตน
              </div>

              <div className="surface-card-soft" style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--navy)', marginBottom: 10 }}>
                  <Lock size={17} />
                  <span>ขอบเขตข้อมูลแบบอ่านอย่างเดียวที่จะขอความยินยอมเมื่อเชื่อมต่อจริง</span>
                </div>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: 15, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <li>
                    <strong>ชื่อ-นามสกุล และวันเดือนปีเกิด:</strong> ใช้เพื่อคำนวณอายุปัจจุบันและจำนวนปีที่เหลือก่อนเกษียณอัตโนมัติ
                  </li>
                  <li>
                    <strong>การขอความยินยอมล่วงหน้า:</strong> ผู้ใช้ต้องกดยินยอมบนแอป ThaID ของกรมการปกครองด้วยตนเองทุกครั้งก่อนส่งข้อมูล
                  </li>
                  <li>
                    <strong>ไม่เข้าถึงสิทธิ์ทำธุรกรรม:</strong> LIFE//SHIFT เป็นเครื่องมือช่วยวิเคราะห์แผนการเงิน ไม่สามารถสั่งย้ายเงินหรือเปลี่ยนแผนจริงแทนสมาชิกได้
                  </li>
                </ul>
              </div>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setView('signin')}
              >
                <ArrowLeft size={16} />
                <span>กลับไปหน้าเข้าสู่ระบบด้วยอีเมล</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Mode Switch Tabs inside Modal */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  background: 'var(--ice-gray)',
                  padding: 4,
                  borderRadius: 12,
                  gap: 4,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setView('signin');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 9,
                    border: 'none',
                    fontWeight: 700,
                    fontSize: 15,
                    cursor: 'pointer',
                    background: view === 'signin' ? 'var(--white)' : 'transparent',
                    color: view === 'signin' ? 'var(--navy)' : 'var(--text-secondary)',
                  }}
                >
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('signup');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 9,
                    border: 'none',
                    fontWeight: 700,
                    fontSize: 15,
                    cursor: 'pointer',
                    background: view === 'signup' ? 'var(--white)' : 'transparent',
                    color: view === 'signup' ? 'var(--navy)' : 'var(--text-secondary)',
                  }}
                >
                  สมัครสมาชิกใหม่
                </button>
              </div>

              {!isSupabaseConfigured && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'var(--ice-gray)',
                    fontSize: 14,
                    color: 'var(--text-secondary)',
                  }}
                >
                  ขณะนี้ระบบทำงานในโหมดไม่เชื่อมต่อฐานข้อมูล (ตั้งค่า <code>VITE_SUPABASE_URL</code> และ{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> ในไฟล์ <code>.env</code> เพื่อเปิดใช้งานบัญชีจริง)
                </div>
              )}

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
                    fontSize: 14.5,
                  }}
                >
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {infoMsg && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'var(--emerald-bg)',
                    border: '1px solid var(--emerald-border)',
                    color: 'var(--emerald-dark)',
                    fontSize: 14.5,
                  }}
                >
                  <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{infoMsg}</span>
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
                      placeholder="เช่น พิมพ์ชนก ใจดี"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                )}

                <div className="input-block" style={{ marginBottom: 16 }}>
                  <label className="input-label" htmlFor="auth-email" style={{ display: 'block', marginBottom: 6 }}>
                    อีเมล
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    className="text-input"
                    placeholder="name@agency.go.th"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </div>

                <div className="input-block" style={{ marginBottom: 20 }}>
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
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-navy"
                  style={{ width: '100%' }}
                >
                  {view === 'signin' ? <Mail size={18} /> : <UserPlus size={18} />}
                  <span>
                    {submitting
                      ? 'กำลังดำเนินการ...'
                      : view === 'signin'
                      ? 'เข้าสู่ระบบ'
                      : 'สมัครสมาชิกและบันทึกแผนเริ่มต้น'}
                  </span>
                </button>
              </form>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  color: 'var(--text-muted)',
                  fontSize: 13.5,
                }}
              >
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                <span>หรือดูแนวทางเชื่อมต่อภาครัฐ</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              </div>

              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%', fontSize: 14.5 }}
                onClick={() => setView('thaid')}
              >
                <ShieldCheck size={18} color="#C6A66B" />
                <span>เข้าสู่ระบบด้วย ThaID (ตัวอย่างการเชื่อมต่อมาตรฐาน OAuth 2.0)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
