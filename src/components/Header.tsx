import React from 'react';
import { LogIn, LogOut, UserCheck } from 'lucide-react';
import { GPF_PERSONA_PRESETS } from '../data/gpfConstants';
import type { PersonaSegmentId, WorkspaceTab } from '../types/lifeshift';

interface HeaderProps {
  activeTab: WorkspaceTab;
  activePersonaId: PersonaSegmentId;
  authenticatedUserName: string | null;
  onSelectTab: (tab: WorkspaceTab) => void;
  onSelectPersona: (personaId: PersonaSegmentId) => void;
  onOpenAuthModal: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  activePersonaId,
  authenticatedUserName,
  onSelectTab,
  onSelectPersona,
  onOpenAuthModal,
  onSignOut,
}) => {
  const steps: { id: WorkspaceTab; step: number; label: string }[] = [
    { id: 'cashflow', step: 1, label: 'เช็กความไหววันนี้' },
    { id: 'simulator', step: 2, label: 'จำลองอนาคต & เลือกแผน' },
    { id: 'cheatsheet', step: 3, label: 'โพยตั้งค่า My GPF' },
  ];

  return (
    <header className="top-header">
      <div className="container">
        <div className="top-header-inner">
          {/* Left: Brand Logo */}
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
                ผู้ช่วยวางแผนชีวิตและการเงินข้าราชการ
              </div>
            </div>
          </button>

          {/* Center: 3 Step-Based Tabs */}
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

          {/* Right: Quick Guest Persona Switcher + Real Supabase Auth */}
          <div className="header-actions">
            {!authenticatedUserName && (
              <div className="persona-switcher" role="group" aria-label="เลือกโปรไฟล์ตัวอย่าง">
                {GPF_PERSONA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`persona-pill-btn ${activePersonaId === p.id ? 'active' : ''}`}
                    onClick={() => onSelectPersona(p.id)}
                  >
                    {p.shortSwitchLabelTh}
                  </button>
                ))}
              </div>
            )}

            {authenticatedUserName ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="user-badge">
                  <UserCheck size={16} color="#059669" />
                  <span>{authenticatedUserName}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={onSignOut}
                >
                  <LogOut size={15} />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={onOpenAuthModal}
              >
                <LogIn size={15} />
                <span>เข้าสู่ระบบ / สมัครสมาชิก</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
