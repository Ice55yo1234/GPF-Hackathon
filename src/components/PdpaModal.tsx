import React, { useState } from 'react';
import {
  ShieldCheck,
  Download,
  Trash2,
  Lock,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import type { AuthenticatedSession } from '../types/lifeshift';

interface PdpaModalProps {
  isOpen: boolean;
  session: AuthenticatedSession | null;
  onClose: () => void;
  onExportJson: () => Promise<void>;
  onDeleteAccountPermanently: () => Promise<void>;
  onOpenSignIn: () => void;
}

export const PdpaModal: React.FC<PdpaModalProps> = ({
  isOpen,
  session,
  onClose,
  onExportJson,
  onDeleteAccountPermanently,
  onOpenSignIn,
}) => {
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [processing, setProcessing] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setConfirmDeleteStep(false);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pdpa-modal-title">
      <div className="modal-panel" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={22} color="#F2A900" />
            <div>
              <div id="pdpa-modal-title" style={{ fontWeight: 700, fontSize: '1.12rem' }}>
                ศูนย์จัดการข้อมูลส่วนบุคคล (PDPA)
              </div>
              <div style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.86)' }}>
                สิทธิของเจ้าของข้อมูลส่วนบุคคลตามหลักการเก็บข้อมูลเท่าที่จำเป็น
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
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

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Data Minimization Summary */}
          <div className="surface-card-soft" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--royal-blue)', marginBottom: 8 }}>
              <Lock size={17} />
              <span>ขอบเขตการจัดเก็บและการเข้ารหัสข้อมูล</span>
            </div>
            <ul style={{ margin: 0, paddingLeft: 20, fontSize: '0.92rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>
                <strong>ข้อมูลที่จัดเก็บเพื่อคำนวณเท่านั้น:</strong> ชื่อ-นามสกุล, อีเมล, อายุ, เงินเดือน, ค่าใช้จ่ายรายเดือน, อัตราดอกเบี้ยสหกรณ์, ยอดสะสม กบข., อัตราออมเพิ่ม, แผนการลงทุนที่เลือก และเป้าหมายรายได้หลังเกษียณ
              </li>
              <li>
                <strong>ข้อมูลต้องห้ามที่ระบบไม่ขอและไม่เก็บเด็ดขาด:</strong> เลขประจำตัวประชาชน 13 หลัก, เลขที่บัญชีธนาคาร และรหัสผ่านแอปพลิเคชัน My GPF
              </li>
              <li>
                <strong>มาตรการความปลอดภัย:</strong> รหัสผ่านแฮชด้วย Web Crypto SHA-256 พร้อม Salt เฉพาะบุคคล และข้อมูลแผนการเงินเข้ารหัสแบบ AES-256-GCM
              </li>
            </ul>
          </div>

          {/* Data Subject Rights Actions */}
          {session ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '14px 16px',
                  borderRadius: 12,
                  background: 'var(--emerald-bg)',
                  border: '1px solid var(--emerald-border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <CheckCircle2 size={18} color="#059669" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--charcoal)' }}>
                      บัญชีที่เข้าสู่ระบบอยู่: คุณ {session.fullName}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      อีเมล: {session.email}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 1: Export JSON */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  padding: '16px 18px',
                  borderRadius: 14,
                  border: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--charcoal)' }}>
                    สิทธิในการขอรับและโอนย้ายข้อมูล
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    ดาวน์โหลดข้อมูลบัญชีและตัวเลขแผนการเงินทั้งหมดของคุณในรูปแบบไฟล์มาตรฐาน JSON
                  </div>
                </div>
                <button
                  type="button"
                  disabled={processing}
                  className="btn btn-royal btn-sm"
                  style={{ flexShrink: 0 }}
                  onClick={async () => {
                    setProcessing(true);
                    try {
                      await onExportJson();
                    } finally {
                      setProcessing(false);
                    }
                  }}
                >
                  <Download size={15} />
                  <span>ส่งออกข้อมูลของฉัน (Export JSON)</span>
                </button>
              </div>

              {/* Right 2: Permanent Erasure */}
              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: 14,
                  border: '1px solid var(--danger-border)',
                  background: 'var(--danger-bg)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <AlertTriangle size={16} />
                      <span>สิทธิในการขอลบและทำลายข้อมูลส่วนบุคคล</span>
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      ลบบัญชีผู้ใช้งานและข้อมูลแผนการเงินที่เข้ารหัสไว้ทั้งหมดอย่างถาวรทันที
                    </div>
                  </div>

                  {!confirmDeleteStep ? (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setConfirmDeleteStep(true)}
                    >
                      <Trash2 size={15} />
                      <span>ลบบัญชีและข้อมูลทั้งหมดถาวร</span>
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setConfirmDeleteStep(false)}
                      >
                        ยกเลิก
                      </button>
                      <button
                        type="button"
                        disabled={processing}
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          setProcessing(true);
                          try {
                            await onDeleteAccountPermanently();
                            handleClose();
                          } finally {
                            setProcessing(false);
                          }
                        }}
                      >
                        <Trash2 size={15} />
                        <span>ยืนยันลบบัญชีถาวรทันที</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: '18px 20px',
                borderRadius: 14,
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: 'var(--charcoal)' }}>
                  คุณยังไม่ได้เข้าสู่ระบบบัญชีสมาชิก
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  เข้าสู่ระบบเพื่อส่งออกไฟล์ JSON ของคุณ หรือสั่งลบบัญชีและข้อมูลส่วนบุคคลถาวร
                </div>
              </div>
              <button
                type="button"
                className="btn btn-royal btn-sm"
                onClick={() => {
                  handleClose();
                  onOpenSignIn();
                }}
              >
                เข้าสู่ระบบสมาชิก
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
