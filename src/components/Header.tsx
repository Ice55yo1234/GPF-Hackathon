import React from 'react';
import { LogIn, LogOut, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import type { AuthenticatedSession, FontScale, WorkspaceTab } from '../types/lifeshift';

interface HeaderProps {
  activeTab: WorkspaceTab;
  fontScale: FontScale;
  session: AuthenticatedSession | null;
  onChangeFontScale: (scale: FontScale) => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenAuthModal: (initialTab: 'signin' | 'signup') => void;
  onOpenPdpaModal: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  fontScale,
  session,
  onChangeFontScale,
  onSelectTab,
  onOpenAuthModal,
  onOpenPdpaModal,
  onSignOut,
}) => {
  const steps: { id: WorkspaceTab; step: number; label: string }[] = [
    { id: 'cashflow', step: 1, label: 'เช็กความไหววันนี้' },
    { id: 'simulator', step: 2, label: 'จำลองอนาคต & เลือกแผน' },
    { id: 'cheatsheet', step: 3, label: 'โพยตั้งค่า My GPF' },
  ];

  const fontOptions: { id: FontScale; label: string }[] = [
    { id: 'sm', label: 'ก เล็ก' },
    { id: 'md', label: 'ก กลาง' },
    { id: 'lg', label: 'ก ใหญ่' },
  ];

  return (
    <>
      {/* Top Dark Charcoal Utility Bar (#12161F) */}
      <div className="utility-bar">
        <div className="container">
          <div className="utility-bar-inner">
            <div>
              บริการวางแผนการเงินเพื่อการเกษียณสำหรับสมาชิก กบข. • เข้ารหัสข้อมูลตามหลักคุ้มครองข้อมูลส่วนบุคคล (PDPA)
            </div>

            <div className="utility-right">
              <div className="font-scaler" role="group" aria-label="ปรับขนาดตัวอักษร">
                <span style={{ paddingLeft: 6, color: 'rgba(255,255,255,0.7)' }}>ขนาดอักษร:</span>
                {fontOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`font-scale-btn ${fontScale === opt.id ? 'active' : ''}`}
                    onClick={() => onChangeFontScale(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="utility-link-btn"
                onClick={onOpenPdpaModal}
              >
                <ShieldCheck size={14} color="#F2A900" />
                <span>จัดการข้อมูลส่วนบุคคล (PDPA)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main White Institutional Header */}
      <header className="top-header">
        <div className="container">
          <div className="top-header-inner">
            <button
              type="button"
              className="brand-btn"
              onClick={() => onSelectTab('cashflow')}
            >
              <div className="brand-mark-box">
                L<span>//</span>S
              </div>
              <div>
                <div className="brand-name">
                  LIFE<span>//</span>SHIFT
                </div>
                <div className="brand-tagline">
                  แพลตฟอร์มวางแผนชีวิตและการเงินข้าราชการ
                </div>
              </div>
            </button>

            <nav className="step-tabs" aria-label="ขั้นตอนการวางแผน">
              {steps.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`step-tab-btn ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => onSelectTab(item.id)}
                >
                  <span className="step-badge">{item.step}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="header-actions">
              {session ? (
                <>
                  <span className="user-badge">
                    <UserCheck size={16} color="#059669" />
                    <span>คุณ {session.fullName}</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={onSignOut}
                  >
                    <LogOut size={15} />
                    <span>ออกจากระบบ</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onOpenAuthModal('signin')}
                  >
                    <LogIn size={15} />
                    <span>เข้าสู่ระบบ</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => onOpenAuthModal('signup')}
                  >
                    <UserPlus size={15} />
                    <span>สมัครสมาชิก</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};
