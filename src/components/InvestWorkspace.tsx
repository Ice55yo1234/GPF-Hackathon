import React, { useMemo } from 'react';
import { Leaf, Check, ArrowRight, ShieldCheck, Globe } from 'lucide-react';
import { INVESTMENT_PLANS } from '../data/gpfConstants';
import {
  compareInvestmentPlans,
  formatCompactTHB,
  formatTHB,
} from '../utils/gpfCalculator';
import type { FinancialInput, InvestmentPlanId } from '../types/lifeshift';

interface InvestWorkspaceProps {
  currentSimInput: FinancialInput;
  selectedPlanId: InvestmentPlanId;
  onSelectPlan: (planId: InvestmentPlanId) => void;
  onGoToReport: () => void;
}

export const InvestWorkspace: React.FC<InvestWorkspaceProps> = ({
  currentSimInput,
  selectedPlanId,
  onSelectPlan,
  onGoToReport,
}) => {
  const rows = useMemo(
    () => compareInvestmentPlans(currentSimInput),
    [currentSimInput]
  );

  return (
    <div className="main-workspace">
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        <div className="section-heading-bar" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="screen-title">แผนการลงทุน กบข. และการลงทุนอย่างรับผิดชอบ (ESG)</h1>
            <p className="screen-subtitle">
              เปรียบเทียบผลลัพธ์คาดการณ์และความเสี่ยงของ 4 แผนลงทุนหลัก เพื่อเลือกแผนที่เหมาะกับอายุราชการที่เหลือของคุณ
            </p>
          </div>
          <button type="button" className="btn btn-royal" onClick={onGoToReport}>
            <span>ออกรายงานสรุปแผนและโพยตั้งค่า My GPF</span>
            <ArrowRight size={17} />
          </button>
        </div>

        {/* Section 1: 4 Investment Plan Cards & Matrix */}
        <section id="section-plans-4" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="grid-2">
            {INVESTMENT_PLANS.map((plan) => {
              const isSelected = plan.id === selectedPlanId;
              const comp = rows.find((r) => r.plan.id === plan.id);
              return (
                <div key={plan.id} className={`plan-card ${isSelected ? 'selected' : ''}`}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span style={{ fontSize: '1.18rem', fontWeight: 700, color: 'var(--royal-blue)' }}>
                        {plan.nameTh}
                      </span>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: 999,
                          background: 'var(--slate-bg)',
                          color: 'var(--charcoal)',
                        }}
                      >
                        คาดการณ์ระยะยาว {(plan.annualReturnRate * 100).toFixed(1)}%/ปี
                      </span>
                      {plan.isEsgSustainable && (
                        <span className="esg-pill">
                          <Leaf size={13} />
                          {plan.esgBadgeTh}
                        </span>
                      )}
                    </div>

                    <p style={{ margin: '0 0 6px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {plan.allocationSummaryTh}
                    </p>
                    <p style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--charcoal)' }}>
                      <strong>เหมาะกับใคร:</strong> {plan.suitableForTh}
                    </p>

                    {comp && (
                      <div style={{ display: 'flex', gap: 16, fontSize: '0.86rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                        <span>
                          เงินก้อน ณ 60:{' '}
                          <strong className="tabular-nums" style={{ color: 'var(--charcoal)' }}>
                            {formatCompactTHB(comp.totalProjectedFund)}
                          </strong>
                        </span>
                        <span>
                          รายได้รวม/เดือน:{' '}
                          <strong className="tabular-nums" style={{ color: 'var(--royal-blue)' }}>
                            {formatTHB(comp.totalProjectedMonthlyTodayValue)} บ.
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectPlan(plan.id)}
                    className={`btn ${isSelected ? 'btn-emerald' : 'btn-outline'}`}
                    style={{ flexShrink: 0 }}
                  >
                    {isSelected && <Check size={16} />}
                    <span>{isSelected ? 'แผนที่เลือก' : 'เลือกแผนนี้'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Detailed Institutional Comparison Table */}
          <div className="surface-card" style={{ overflowX: 'auto' }}>
            <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem', color: 'var(--charcoal)' }}>
              ตารางเปรียบเทียบตัวเลขคาดการณ์ทั้ง 4 แผนตามข้อมูลของคุณ
            </h2>
            <table className="inst-table">
              <thead>
                <tr>
                  <th>ชื่อแผนการลงทุน</th>
                  <th>ระดับความเสี่ยง</th>
                  <th style={{ textAlign: 'right' }}>ผลตอบแทนคาดการณ์</th>
                  <th style={{ textAlign: 'right' }}>เงินก้อน กบข. ณ อายุ 60</th>
                  <th style={{ textAlign: 'right' }}>รายได้รวม/เดือน (มูลค่าปัจจุบัน)</th>
                  <th style={{ textAlign: 'right' }}>ผลกระทบกรณีตลาดตก -20%</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.plan.id}
                    className={r.plan.id === selectedPlanId ? 'highlight-row' : ''}
                  >
                    <td>{r.plan.nameTh}</td>
                    <td>{r.plan.riskLevelTh}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>
                      {(r.plan.annualReturnRate * 100).toFixed(1)}%/ปี
                    </td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>
                      {formatCompactTHB(r.totalProjectedFund)}
                    </td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>
                      {formatTHB(r.totalProjectedMonthlyTodayValue)} บ./ด.
                    </td>
                    <td className="tabular-nums" style={{ textAlign: 'right', color: r.crisisDipPercent > 12 ? 'var(--danger)' : 'var(--text-secondary)' }}>
                      -{r.crisisDipPercent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: ESG & Sustainable Thai Economy */}
        <section id="section-esg-vision" className="surface-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Globe size={22} color="#059669" />
            <h2 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--charcoal)' }}>
              การลงทุนอย่างรับผิดชอบ (ESG) และการขับเคลื่อนเศรษฐกิจไทยยั่งยืน
            </h2>
          </div>

          <div className="grid-3">
            <div className="surface-card-soft">
              <div style={{ fontWeight: 700, color: 'var(--emerald-dark)', marginBottom: 6 }}>
                สิ่งแวดล้อม (Environment)
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                ส่งเสริมการลงทุนในองค์กรที่บริหารจัดการทรัพยากรและพลังงานสะอาด ลดความเสี่ยงจากการเปลี่ยนแปลงสภาพภูมิอากาศต่อพอร์ตลงทุนระยะยาวของสมาชิก
              </p>
            </div>

            <div className="surface-card-soft">
              <div style={{ fontWeight: 700, color: 'var(--royal-blue)', marginBottom: 6 }}>
                สังคมและคุณภาพชีวิต (Social)
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                สนับสนุนกิจการที่ดูแลแรงงาน ชุมชน และผู้มีส่วนได้เสียอย่างเป็นธรรม สร้างรากฐานเศรษฐกิจไทยที่เติบโตอย่างทั่วถึงและมั่นคง
              </p>
            </div>

            <div className="surface-card-soft">
              <div style={{ fontWeight: 700, color: '#8A5D00', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={16} />
                <span>ธรรมาภิบาล (Governance)</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                คัดกรองบริษัทที่มีความโปร่งใส ตรวจสอบได้ และมีวินัยทางการเงินที่เข้มแข็ง เพื่อคุ้มครองเงินออมวัยเกษียณของข้าราชการไทยในระยะยาว
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
