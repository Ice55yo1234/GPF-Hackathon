import React from 'react';
import {
  Wallet,
  Landmark,
  Leaf,
  FileSpreadsheet,
  ArrowRight,
  BookmarkCheck,
  ShieldCheck,
} from 'lucide-react';
import { getPlanById } from '../data/gpfConstants';
import { formatCompactTHB, formatTHB } from '../utils/gpfCalculator';
import type {
  AuthenticatedSession,
  PersonalPlanData,
  SimulationResult,
  WorkspaceSection,
} from '../types/lifeshift';

interface HomeWorkspaceProps {
  session: AuthenticatedSession | null;
  plan: PersonalPlanData;
  result: SimulationResult;
  onUpdatePlan: (patch: Partial<PersonalPlanData>) => void;
  onNavigate: (section: WorkspaceSection, anchorId?: string) => void;
  onSaveOrRegister: () => void;
}

export const HomeWorkspace: React.FC<HomeWorkspaceProps> = ({
  session,
  plan,
  result,
  onUpdatePlan,
  onNavigate,
  onSaveOrRegister,
}) => {
  const activePlan = getPlanById(plan.selectedPlan);

  const quickLaunchItems = [
    {
      title: '1. วางแผนการเงินและหนี้สหกรณ์',
      desc: 'วิเคราะห์เพดานออมเพิ่มรายวัน เทียบดอกเบี้ยสหกรณ์ และคำนวณภาษี ภ.ง.ด.91',
      section: 'planning' as const,
      anchor: 'section-safe-save',
      icon: <Wallet size={22} color="#0B4F9F" />,
    },
    {
      title: '2. จำลองเงินเกษียณและบำนาญราชการ',
      desc: 'ผสานสูตรบำนาญกรมบัญชีกลางเข้ากับเงินก้อน กบข. และทดสอบวิกฤตตลาด -20%',
      section: 'future' as const,
      anchor: 'section-pension-sim',
      icon: <Landmark size={22} color="#0B4F9F" />,
    },
    {
      title: '3. แผนการลงทุนและหลักการ ESG',
      desc: 'เปรียบเทียบ 4 แผนลงทุนหลัก กบข. เพื่อผลตอบแทนที่มั่นคงและเศรษฐกิจไทยยั่งยืน',
      section: 'invest' as const,
      anchor: 'section-plans-4',
      icon: <Leaf size={22} color="#059669" />,
    },
    {
      title: '4. รายงานสรุปแผนและตั้งค่า My GPF',
      desc: 'ออกรายงานทางการขนาด A4 หน้าเดียว พร้อมขั้นตอนตั้งค่าบนแอปพลิเคชัน My GPF',
      section: 'report' as const,
      anchor: 'section-executive-report',
      icon: <FileSpreadsheet size={22} color="#D49200" />,
    },
  ];

  return (
    <div>
      {/* Institutional Executive Hero Banner */}
      <section className="exec-hero">
        <div className="container">
          <div className="exec-hero-grid">
            <div>
              <div className="exec-eyebrow">
                <ShieldCheck size={15} />
                <span>กองทุนบำเหน็จบำนาญข้าราชการ • ระบบวิเคราะห์ความมั่นคงทางการเงินรายบุคคล</span>
              </div>
              <h1 className="exec-hero-title">
                {session
                  ? `ศูนย์บัญชาการแผนเกษียณของคุณ ${session.fullName}`
                  : 'วางแผนบำนาญราชการ กองทุน กบข. และสิทธิลดหย่อนภาษีอย่างแม่นยำ'}
              </h1>
              <p className="exec-hero-desc">
                ประมวลผลด้วยสูตรบำนาญกรมบัญชีกลางและขั้นบันไดภาษีเงินได้บุคคลธรรมดา (ภ.ง.ด.91) ตามจริง
                ช่วยให้ข้าราชการตัดสินใจออมเพิ่มและเลือกแผนการลงทุนได้อย่างมั่นใจโดยไม่กระทบสภาพคล่องรายเดือน
              </p>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-gold btn-lg"
                  onClick={() => onNavigate('planning', 'section-safe-save')}
                >
                  <span>เริ่มวิเคราะห์แผนการเงินของคุณ</span>
                  <ArrowRight size={19} />
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-lg"
                  style={{ background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.35)' }}
                  onClick={onSaveOrRegister}
                >
                  <BookmarkCheck size={18} />
                  <span>{session ? 'บันทึกแผนปัจจุบันลงบัญชี' : 'ลงทะเบียนจัดเก็บแผนส่วนตัว'}</span>
                </button>
              </div>
            </div>

            {/* Live Executive Readiness Snapshot */}
            <div className="exec-snapshot-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FFE08A' }}>
                  สรุปสถานะแผนปัจจุบันของคุณ ณ อายุ 60 ปี
                </span>
                <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)' }}>
                  {activePlan.nameTh} • ออมเพิ่ม {plan.extraSavingPct}%
                </span>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.8)' }}>
                  รายได้รวมต่อเดือนหลังเกษียณ (ในมูลค่าอำนาจซื้อปัจจุบัน)
                </div>
                <div className="tabular-nums" style={{ fontSize: '2.35rem', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.15 }}>
                  {formatTHB(result.totalProjectedMonthlyTodayValue)} <span style={{ fontSize: '1.1rem' }}>บาท/เดือน</span>
                </div>
                <div style={{ fontSize: '0.84rem', color: '#A7F3D0', marginTop: 4 }}>
                  {plan.includeGovPensionEstimate
                    ? `บำนาญกรมบัญชีกลาง ${formatTHB(result.estimatedGovPensionTodayValue)} บ. + เงินรายเดือน กบข. ${formatTHB(result.monthlyDrawdownTodayValue)} บ.`
                    : `คำนวณเฉพาะส่วนเงินรายเดือนจาก กบข. ${formatTHB(result.monthlyDrawdownTodayValue)} บ.`}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 10,
                  paddingTop: 14,
                  borderTop: '1px solid rgba(255,255,255,0.16)',
                  fontSize: '0.84rem',
                }}
              >
                <div>
                  <div style={{ color: 'rgba(255,255,255,0.72)' }}>เงินก้อน กบข. ณ 60</div>
                  <strong className="tabular-nums" style={{ fontSize: '1rem' }}>
                    {formatCompactTHB(result.totalProjectedFund)}
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'rgba(255,255,255,0.72)' }}>อายุราชการรวม ณ 60</div>
                  <strong className="tabular-nums" style={{ fontSize: '1rem' }}>
                    {result.projectedServiceYears} ปี ({result.pensionRatioPct}%)
                  </strong>
                </div>
                <div>
                  <div style={{ color: 'rgba(255,255,255,0.72)' }}>ประหยัดภาษีออมเพิ่ม</div>
                  <strong className="tabular-nums" style={{ fontSize: '1rem', color: '#FFE08A' }}>
                    {formatTHB(result.taxImpact.extraAnnualTaxSaved)} บ./ปี
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Home Content */}
      <div className="main-workspace">
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {/* 4 Quick-Launch Cards */}
          <div className="quick-launch-grid">
            {quickLaunchItems.map((item) => (
              <button
                key={item.title}
                type="button"
                className="quick-launch-card"
                onClick={() => onNavigate(item.section, item.anchor)}
              >
                <div>
                  <div style={{ marginBottom: 10 }}>{item.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: '1.02rem', color: 'var(--charcoal)', marginBottom: 6 }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {item.desc}
                  </div>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.86rem', fontWeight: 700, color: 'var(--royal-blue)' }}>
                  <span>เข้าใช้งานเครื่องมือ</span>
                  <ArrowRight size={15} />
                </div>
              </button>
            ))}
          </div>

          {/* Quick Personal Baseline Input Bar */}
          <div className="surface-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--charcoal)' }}>
                  ข้อมูลพื้นฐานรับราชการของคุณ
                </h2>
                <p style={{ margin: '3px 0 0', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                  ระบุข้อมูลจริงของคุณด้านล่างเพื่อให้ทุกเครื่องมือในแพลตฟอร์มคำนวณบำนาญ กบข. และภาษีได้ตรงตามสิทธิของคุณทันที
                </p>
              </div>
              <button
                type="button"
                className="btn btn-royal"
                onClick={() => onNavigate('future', 'section-pension-sim')}
              >
                <span>ดูผลจำลองบำนาญ + กบข. อย่างละเอียด</span>
                <ArrowRight size={17} />
              </button>
            </div>

            <div className="grid-4">
              <div>
                <label className="input-label" htmlFor="home-age" style={{ display: 'block', marginBottom: 6 }}>
                  อายุปัจจุบัน (ปี)
                </label>
                <input
                  id="home-age"
                  type="number"
                  className="text-input tabular-nums"
                  min={18}
                  max={59}
                  value={plan.age}
                  onChange={(e) =>
                    onUpdatePlan({ age: Math.max(18, Math.min(59, Number(e.target.value) || 35)) })
                  }
                />
              </div>

              <div>
                <label className="input-label" htmlFor="home-service" style={{ display: 'block', marginBottom: 6 }}>
                  อายุราชการปัจจุบัน (ปี)
                </label>
                <input
                  id="home-service"
                  type="number"
                  className="text-input tabular-nums"
                  min={0}
                  max={42}
                  value={plan.yearsOfService}
                  onChange={(e) =>
                    onUpdatePlan({
                      yearsOfService: Math.max(0, Math.min(42, Number(e.target.value) || 0)),
                    })
                  }
                />
              </div>

              <div>
                <label className="input-label" htmlFor="home-salary" style={{ display: 'block', marginBottom: 6 }}>
                  อัตราเงินเดือนปัจจุบัน (บาท)
                </label>
                <input
                  id="home-salary"
                  type="number"
                  className="text-input tabular-nums"
                  min={10000}
                  max={250000}
                  step={500}
                  value={plan.salary}
                  onChange={(e) =>
                    onUpdatePlan({ salary: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </div>

              <div>
                <label className="input-label" htmlFor="home-balance" style={{ display: 'block', marginBottom: 6 }}>
                  ยอดเงินสะสม กบข. ปัจจุบัน (บาท)
                </label>
                <input
                  id="home-balance"
                  type="number"
                  className="text-input tabular-nums"
                  min={0}
                  step={10000}
                  value={plan.currentGpfBalance}
                  onChange={(e) =>
                    onUpdatePlan({ currentGpfBalance: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
