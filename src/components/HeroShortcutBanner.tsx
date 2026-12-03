import React from 'react';
import { Wallet, TrendingUp, Leaf, ClipboardCheck, BookmarkCheck } from 'lucide-react';
import type { AuthenticatedSession, WorkspaceTab } from '../types/lifeshift';

interface HeroShortcutBannerProps {
  activeTab: WorkspaceTab;
  session: AuthenticatedSession | null;
  onShortcutSelect: (target: 'cashflow' | 'simulator' | 'esg_plans' | 'cheatsheet') => void;
  onPromptRegister: () => void;
}

export const HeroShortcutBanner: React.FC<HeroShortcutBannerProps> = ({
  activeTab,
  session,
  onShortcutSelect,
  onPromptRegister,
}) => {
  const shortcuts = [
    {
      id: 'cashflow' as const,
      isActive: activeTab === 'cashflow',
      title: '1. เช็กความไหว & หนี้สหกรณ์',
      desc: 'คำนวณเพดานออมเพิ่มรายวันหลังหักภาษี',
      icon: <Wallet size={20} />,
    },
    {
      id: 'simulator' as const,
      isActive: activeTab === 'simulator',
      title: '2. จำลองอนาคต & บำนาญ',
      desc: 'คำนวณบำนาญกรมบัญชีกลางคู่เงินก้อน กบข.',
      icon: <TrendingUp size={20} />,
    },
    {
      id: 'esg_plans' as const,
      isActive: false,
      title: '3. เลือกแผนลงทุน ESG',
      desc: 'เปรียบเทียบ 4 แผนลงทุนเพื่อความยั่งยืน',
      icon: <Leaf size={20} />,
    },
    {
      id: 'cheatsheet' as const,
      isActive: activeTab === 'cheatsheet',
      title: '4. โพยตั้งค่า My GPF',
      desc: 'สรุปขั้นตอนตั้งค่าจริงและบันทึกแผนส่วนตัว',
      icon: <ClipboardCheck size={20} />,
    },
  ];

  return (
    <section className="gpf-hero-banner">
      <div className="container">
        <div className="gpf-hero-top">
          <div>
            <div className="gpf-hero-eyebrow">
              <span>กองทุนบำเหน็จบำนาญข้าราชการ • ผู้ช่วยวางแผนส่วนตัว</span>
            </div>
            <h1 className="gpf-hero-title">
              {session
                ? `แผนอนาคตทางการเงินของคุณ ${session.fullName}`
                : 'วางแผนเงินเกษียณและบริหารหนี้สหกรณ์อย่างมั่นใจในที่เดียว'}
            </h1>
            <p className="gpf-hero-subtitle">
              {session
                ? 'ข้อมูลแผนการเงินของคุณได้รับการเข้ารหัสและจัดเก็บอย่างปลอดภัย สามารถปรับตัวเลขและบันทึกอัปเดตได้ทุกเวลา'
                : 'คำนวณด้วยตัวเลขจริงของคุณได้ทันทีด้านล่าง และสมัครสมาชิกเพื่อบันทึกแผนส่วนตัวไว้ใช้งานต่อเนื่อง'}
            </p>
          </div>

          {!session && (
            <button
              type="button"
              className="btn btn-gold"
              onClick={onPromptRegister}
            >
              <BookmarkCheck size={18} />
              <span>สร้างบัญชีบันทึกแผนส่วนตัว</span>
            </button>
          )}
        </div>

        {/* 4-Card Quick-Action Shortcut Bar */}
        <div className="quick-shortcut-grid">
          {shortcuts.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`shortcut-card ${item.isActive ? 'active' : ''}`}
              onClick={() => onShortcutSelect(item.id)}
            >
              <div className="shortcut-icon-box">{item.icon}</div>
              <div>
                <div className="shortcut-title">{item.title}</div>
                <div className="shortcut-desc">{item.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
