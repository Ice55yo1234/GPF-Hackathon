import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Calculator,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCheck,
  BookmarkCheck,
  ChevronRight,
} from 'lucide-react';
import type {
  AuthenticatedSession,
  FontScale,
  WorkspaceSection,
} from '../types/lifeshift';

interface HeaderProps {
  activeSection: WorkspaceSection;
  fontScale: FontScale;
  session: AuthenticatedSession | null;
  onChangeFontScale: (scale: FontScale) => void;
  onNavigate: (section: WorkspaceSection, anchorId?: string) => void;
  onOpenAuthModal: (initialTab: 'signin' | 'signup') => void;
  onOpenPdpaModal: () => void;
  onSavePlanNow: () => void;
  onSignOut: () => void;
}

interface NavMenuConfig {
  id: WorkspaceSection;
  label: string;
  items?: Array<{
    label: string;
    anchorId?: string;
    customAction?: 'pdpa';
  }>;
}

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  fontScale,
  session,
  onChangeFontScale,
  onNavigate,
  onOpenAuthModal,
  onOpenPdpaModal,
  onSavePlanNow,
  onSignOut,
}) => {
  const [openDropdown, setOpenDropdown] = useState<WorkspaceSection | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const menus: NavMenuConfig[] = [
    {
      id: 'home',
      label: 'หน้าหลัก',
    },
    {
      id: 'planning',
      label: 'วางแผนการเงินและหนี้สิน',
      items: [
        { label: '1. วิเคราะห์ความสามารถในการออม', anchorId: 'section-safe-save' },
        { label: '2. เปรียบเทียบโปะหนี้สหกรณ์ vs ออมเพิ่ม กบข.', anchorId: 'section-debt-compare' },
        { label: '3. คำนวณประหยัดภาษี ภ.ง.ด.91', anchorId: 'section-tax-pnd91' },
      ],
    },
    {
      id: 'future',
      label: 'จำลองอนาคตและบำนาญ',
      items: [
        { label: '1. จำลองเงินเกษียณและบำนาญราชการ', anchorId: 'section-pension-sim' },
        { label: '2. ทดสอบวิกฤตตลาดผันผวน -20%', anchorId: 'section-crisis-test' },
        { label: '3. ปรับเป้าหมายรายได้หลังเกษียณ', anchorId: 'section-target-goal' },
      ],
    },
    {
      id: 'invest',
      label: 'แผนการลงทุนและ ESG',
      items: [
        { label: '1. เปรียบเทียบ 4 แผนลงทุนหลัก กบข.', anchorId: 'section-plans-4' },
        { label: '2. การลงทุนอย่างรับผิดชอบ ESG & เศรษฐกิจไทยยั่งยืน', anchorId: 'section-esg-vision' },
      ],
    },
    {
      id: 'report',
      label: 'บริการสมาชิกและตั้งค่า My GPF',
      items: [
        { label: '1. ใบสรุปตั้งค่าแอป My GPF ส่วนตัว', anchorId: 'section-executive-report' },
        { label: '2. จัดการข้อมูลส่วนบุคคล PDPA', customAction: 'pdpa' },
      ],
    },
  ];

  const fontOptions: Array<{ id: FontScale; label: string }> = [
    { id: 'sm', label: 'ก เล็ก' },
    { id: 'md', label: 'ก กลาง' },
    { id: 'lg', label: 'ก ใหญ่' },
  ];

  return (
    <div ref={headerRef}>
      {/* Top Utility Bar (#0B0E14) */}
      <div className="utility-bar">
        <div className="container">
          <div className="utility-bar-inner">
            <div className="utility-badge">
              <ShieldCheck size={15} color="#F2A900" />
              <span>ระบบผู้ช่วยวางแผนความมั่นคงทางการเงินสมาชิก กบข. • มาตรฐานความปลอดภัย PDPA</span>
            </div>

            <div className="utility-right">
              <div className="font-scaler" role="group" aria-label="ปรับขนาดตัวอักษร">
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
                className="utility-action-btn"
                onClick={() => onNavigate('planning', 'section-tax-pnd91')}
              >
                <Calculator size={14} color="#F2A900" />
                <span>คำนวณลดหย่อนภาษี</span>
              </button>

              {session ? (
                <div className="profile-menu-wrap">
                  <button
                    type="button"
                    className="utility-auth-btn"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                  >
                    <UserCheck size={15} />
                    <span>คุณ {session.fullName}</span>
                    <ChevronDown size={14} />
                  </button>

                  {profileMenuOpen && (
                    <div className="profile-dropdown">
                      <div style={{ padding: '6px 12px 8px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 4 }}>
                        <div style={{ fontWeight: 700, color: '#FFFFFF', fontSize: '0.9rem' }}>
                          คุณ {session.fullName}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.65)' }}>
                          {session.email}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onSavePlanNow();
                        }}
                      >
                        <BookmarkCheck size={16} color="#059669" />
                        <span>บันทึกแผนปัจจุบันลงบัญชี</span>
                      </button>

                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenPdpaModal();
                        }}
                      >
                        <ShieldCheck size={16} color="#F2A900" />
                        <span>จัดการข้อมูลส่วนบุคคล (PDPA)</span>
                      </button>

                      <button
                        type="button"
                        className="profile-dropdown-item"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onSignOut();
                        }}
                      >
                        <LogOut size={16} color="#F87171" />
                        <span>ออกจากระบบ</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="utility-auth-btn"
                  onClick={() => onOpenAuthModal('signin')}
                >
                  <LogIn size={14} />
                  <span>เข้าสู่ระบบสมาชิก</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Institutional Main Navigation Bar (#12161F) */}
      <header className="inst-navbar">
        <div className="container">
          <div className="inst-navbar-inner">
            <button
              type="button"
              className="brand-btn"
              onClick={() => onNavigate('home')}
            >
              <div className="brand-crest">
                L<span>//</span>S
              </div>
              <div>
                <div className="brand-title">
                  LIFE<span>//</span>SHIFT
                </div>
                <div className="brand-subtitle">
                  แพลตฟอร์มวางแผนการเงินและบำนาญสมาชิก กบข.
                </div>
              </div>
            </button>

            <nav className="inst-nav-list" aria-label="เมนูหลัก">
              {menus.map((menu) => {
                const isOpen = openDropdown === menu.id;
                const isActive = activeSection === menu.id;

                return (
                  <div
                    key={menu.id}
                    className="inst-nav-item"
                    onMouseEnter={() => menu.items && setOpenDropdown(menu.id)}
                    onMouseLeave={() => menu.items && setOpenDropdown(null)}
                  >
                    <button
                      type="button"
                      className={`inst-nav-trigger ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        if (!menu.items) {
                          setOpenDropdown(null);
                          onNavigate(menu.id);
                        } else {
                          onNavigate(menu.id);
                          setOpenDropdown((prev) => (prev === menu.id ? null : menu.id));
                        }
                      }}
                    >
                      <span>{menu.label}</span>
                      {menu.items && <ChevronDown size={15} />}
                    </button>

                    {menu.items && isOpen && (
                      <div className="inst-dropdown-menu" role="menu">
                        {menu.items.map((sub) => (
                          <button
                            key={sub.label}
                            type="button"
                            className="inst-dropdown-link"
                            onClick={() => {
                              setOpenDropdown(null);
                              if (sub.customAction === 'pdpa') {
                                onOpenPdpaModal();
                              } else {
                                onNavigate(menu.id, sub.anchorId);
                              }
                            }}
                          >
                            <span>{sub.label}</span>
                            <ChevronRight size={14} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
        </div>
      </header>
    </div>
  );
};
