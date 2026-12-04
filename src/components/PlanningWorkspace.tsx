import React, { useMemo } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Scale,
  Calculator,
  BookmarkCheck,
} from 'lucide-react';
import { THAI_PIT_BRACKETS } from '../data/gpfConstants';
import {
  estimateGpfTaxImpact,
  formatTHB,
  solveCashflowAndDebtComparison,
} from '../utils/gpfCalculator';
import type { PersonalPlanData } from '../types/lifeshift';

interface PlanningWorkspaceProps {
  isLoggedIn: boolean;
  plan: PersonalPlanData;
  planAnnualReturnRate: number;
  onUpdatePlan: (patch: Partial<PersonalPlanData>) => void;
  onApplySafeExtraToFuture: (recommendedExtraPct: number) => void;
  onSavePlan: () => void;
}

export const PlanningWorkspace: React.FC<PlanningWorkspaceProps> = ({
  isLoggedIn,
  plan,
  planAnnualReturnRate,
  onUpdatePlan,
  onApplySafeExtraToFuture,
  onSavePlan,
}) => {
  const yearsToRetire = Math.max(1, 60 - plan.age);

  const solver = useMemo(
    () =>
      solveCashflowAndDebtComparison({
        salary: plan.salary,
        monthlyExpense: plan.monthlyExpense,
        coopDebtRatePct: plan.coopDebtRate,
        planAnnualReturnRate,
        yearsToRetire,
      }),
    [plan.salary, plan.monthlyExpense, plan.coopDebtRate, planAnnualReturnRate, yearsToRetire]
  );

  const taxDetail = useMemo(
    () => estimateGpfTaxImpact(plan.salary, 0.03, plan.extraSavingPct),
    [plan.salary, plan.extraSavingPct]
  );

  const maxBarRate = Math.max(solver.coopAnnualRatePct, solver.gpfEffectiveAnnualPct, 8);
  const coopBarWidth = Math.min(100, (solver.coopAnnualRatePct / maxBarRate) * 100);
  const gpfBarWidth = Math.min(100, (solver.gpfEffectiveAnnualPct / maxBarRate) * 100);

  return (
    <div className="main-workspace">
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        <div className="section-heading-bar" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="screen-title">วางแผนการเงิน หนี้สหกรณ์ และภาษี ภ.ง.ด.91</h1>
            <p className="screen-subtitle">
              ประเมินเพดานออมเพิ่มที่ไม่กระทบค่าใช้จ่ายรายเดือน เปรียบเทียบดอกเบี้ยสหกรณ์ และคำนวณเงินประหยัดภาษีตามขั้นบันไดจริง
            </p>
          </div>
          <button type="button" className="btn btn-outline" onClick={onSavePlan}>
            <BookmarkCheck size={17} />
            <span>{isLoggedIn ? 'บันทึกแผนลงบัญชีสมาชิก' : 'ลงทะเบียนเพื่อบันทึกข้อมูล'}</span>
          </button>
        </div>

        {/* Section 1 & 2: Safe-to-Save & Debt Comparison */}
        <section id="section-safe-save" className="solver-grid">
          <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ margin: '0 0 18px', fontSize: '1.2rem', color: 'var(--royal-blue)' }}>
                1. ข้อมูลรายรับและภาระรายเดือนปัจจุบัน
              </h2>

              <div className="input-block">
                <div className="input-label-row">
                  <label className="input-label" htmlFor="pl-salary">เงินเดือนปัจจุบัน</label>
                  <span className="input-value-pill tabular-nums">{formatTHB(plan.salary)} บาท</span>
                </div>
                <input
                  id="pl-salary"
                  type="number"
                  className="text-input tabular-nums"
                  min={10000}
                  max={250000}
                  step={500}
                  value={plan.salary}
                  onChange={(e) => onUpdatePlan({ salary: Math.max(0, Number(e.target.value) || 0) })}
                />
                <input
                  type="range"
                  className="clean-slider"
                  min={12000}
                  max={120000}
                  step={500}
                  value={Math.min(120000, plan.salary)}
                  onChange={(e) => onUpdatePlan({ salary: Number(e.target.value) })}
                />
              </div>

              <div className="input-block">
                <div className="input-label-row">
                  <label className="input-label" htmlFor="pl-expense">ภาระค่าใช้จ่ายและค่างวดหนี้ต่อเดือน</label>
                  <span className="input-value-pill tabular-nums">{formatTHB(plan.monthlyExpense)} บาท</span>
                </div>
                <input
                  id="pl-expense"
                  type="number"
                  className="text-input tabular-nums"
                  min={0}
                  max={250000}
                  step={500}
                  value={plan.monthlyExpense}
                  onChange={(e) =>
                    onUpdatePlan({ monthlyExpense: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
                <input
                  type="range"
                  className="clean-slider"
                  min={4000}
                  max={Math.max(30000, plan.salary)}
                  step={500}
                  value={Math.min(Math.max(30000, plan.salary), plan.monthlyExpense)}
                  onChange={(e) => onUpdatePlan({ monthlyExpense: Number(e.target.value) })}
                />
              </div>

              <div className="input-block" style={{ marginBottom: 0 }}>
                <div className="input-label-row">
                  <label className="input-label" htmlFor="pl-coop">อัตราดอกเบี้ยเงินกู้สหกรณ์ต่อปี</label>
                  <span className="input-value-pill tabular-nums">{plan.coopDebtRate.toFixed(1)}%</span>
                </div>
                <input
                  id="pl-coop"
                  type="range"
                  className="clean-slider"
                  min={0}
                  max={12}
                  step={0.1}
                  value={plan.coopDebtRate}
                  onChange={(e) => onUpdatePlan({ coopDebtRate: Number(e.target.value) })}
                />
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 6 }}>
                  เลื่อนเป็น 0% หากไม่มีภาระหนี้สหกรณ์ออมทรัพย์
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: 22,
                paddingTop: 16,
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.92rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span>รายรับสุทธิหลังหัก กบข. 3% และภาษี:</span>
              <strong className="tabular-nums" style={{ color: 'var(--charcoal)' }}>
                {formatTHB(solver.takeHomeAtBase3Pct)} บาท/เดือน
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {/* Safe-to-Save Output */}
            <div className="surface-card-royal">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#FFE08A' }}>
                  <ShieldCheck size={19} color="#F2A900" />
                  เพดานออมเพิ่มที่ปลอดภัยต่อสภาพคล่อง
                </span>
                <span
                  style={{
                    padding: '4px 12px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.16)',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                  }}
                >
                  {solver.isTaxExemptBracket
                    ? 'ฐานยกเว้นภาษี 0% (เงินได้สุทธิไม่เกิน 150,000 บ.)'
                    : `ฐานภาษี ภ.ง.ด.91 อัตรา ${solver.marginalTaxRatePct}%`}
                </span>
              </div>

              {solver.recommendedExtraPct > 0 ? (
                <>
                  <div className="hero-number tabular-nums" style={{ color: '#FFFFFF', marginBottom: 8 }}>
                    ออมเพิ่ม {solver.recommendedExtraPct}% • ต้นทุนสุทธิวันละ {formatTHB(solver.dailyNetCostTHB)} บาท
                  </div>
                  <p style={{ margin: 0, fontSize: '0.96rem', color: 'rgba(255,255,255,0.92)' }}>
                    ยอดหักออมเพิ่ม {formatTHB(solver.extraGrossMonthlyTHB)} บาท/เดือน{' '}
                    {solver.extraAnnualTaxSavedTHB > 0
                      ? `(หักเงินประหยัดภาษี ${formatTHB(solver.incrementalMonthlyTaxSavedTHB)} บ./เดือน เหลือจ่ายจริง ${formatTHB(
                          solver.extraNetMonthlyCostTHB
                        )} บ./เดือน)`
                      : '(อยู่ในเกณฑ์ยกเว้นภาษีจึงไม่มีส่วนลดภาษีเพิ่ม จ่ายตามจริง)'}{' '}
                    และยังเหลือสภาพคล่องสำรองอีกเดือนละ{' '}
                    <strong className="tabular-nums">{formatTHB(solver.remainingSafetyBufferTHB)} บาท</strong>
                  </p>
                </>
              ) : (
                <>
                  <div className="hero-number tabular-nums" style={{ color: '#FFE08A', fontSize: '1.8rem', marginBottom: 8 }}>
                    แนะนำคงสะสมตามกฎหมาย 3% เพื่อรักษาสภาพคล่อง
                  </div>
                  <p style={{ margin: 0, fontSize: '0.95rem', color: 'rgba(255,255,255,0.9)' }}>
                    รายจ่ายปัจจุบันใกล้เคียงรายรับสุทธิ คุณยังคงได้รับเงินสมทบรัฐ 3% ({formatTHB(solver.govBaseMonthlyMatchTHB)} บาท/เดือน) เข้าบัญชี กบข. ต่อเนื่อง และค่อยพิจารณาออมเพิ่มเมื่อเลื่อนเงินเดือน
                  </p>
                </>
              )}
            </div>

            {/* Debt vs GPF Comparison */}
            <div id="section-debt-compare" className="surface-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <Scale size={20} color="#0B4F9F" />
                  <h2 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--charcoal)' }}>
                    2. เปรียบเทียบความคุ้มค่า: โปะหนี้สหกรณ์ vs ออมเพิ่ม กบข.
                  </h2>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: '0.93rem' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                      ชำระคืนต้นเงินกู้สหกรณ์ (ประหยัดดอกเบี้ยแน่นอน)
                    </span>
                    <strong className="tabular-nums">{solver.coopAnnualRatePct.toFixed(1)}% ต่อปี</strong>
                  </div>
                  <div className="compare-bar-track">
                    <div
                      className="compare-bar-fill"
                      style={{
                        width: `${Math.max(4, coopBarWidth)}%`,
                        background: solver.winner === 'coop' ? 'var(--royal-blue)' : '#7D97B8',
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: '0.93rem' }}>
                    <span style={{ fontWeight: 600, color: 'var(--royal-blue)' }}>
                      ออมเพิ่ม กบข. (รวมลดหย่อนภาษีจริง + ผลตอบแทนทบต้น)
                    </span>
                    <strong className="tabular-nums" style={{ color: 'var(--emerald-dark)' }}>
                      {solver.gpfEffectiveAnnualPct.toFixed(1)}% ต่อปี
                    </strong>
                  </div>
                  <div className="compare-bar-track">
                    <div
                      className="compare-bar-fill"
                      style={{ width: `${Math.max(6, gpfBarWidth)}%`, background: 'var(--emerald)' }}
                    />
                  </div>
                </div>

                <div className="surface-card-soft" style={{ padding: '13px 16px' }}>
                  <div style={{ fontWeight: 700, color: 'var(--royal-blue)', marginBottom: 3 }}>
                    {solver.verdictTitleTh}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {solver.verdictDetailTh}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-emerald btn-lg"
                style={{ width: '100%' }}
                onClick={() => onApplySafeExtraToFuture(solver.recommendedExtraPct)}
              >
                <span>นำอัตราออมเพิ่มนี้ไปจำลองเงินเกษียณและบำนาญ</span>
                <ArrowRight size={19} />
              </button>
            </div>
          </div>
        </section>

        {/* Section 3: Authentic P.N.D. 91 Tax Calculator */}
        <section id="section-tax-pnd91" className="surface-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calculator size={22} color="#0B4F9F" />
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: 'var(--charcoal)' }}>
                  3. ตารางคำนวณประหยัดภาษีเงินได้บุคคลธรรมดา (ภ.ง.ด.91) ตามจริง
                </h2>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                คำนวณตามประมวลรัษฎากร: หักค่าใช้จ่าย 50% (ไม่เกิน 100,000 บาท) หักลดหย่อนส่วนตัว 60,000 บาท และหักสะสม กบข. พื้นฐาน 3% ก่อนคำนวณส่วนออมเพิ่ม
              </p>
            </div>

            <div style={{ minWidth: 280 }}>
              <div className="input-label-row" style={{ marginBottom: 4 }}>
                <span style={{ fontWeight: 700, color: 'var(--charcoal)' }}>ทดลองปรับอัตราออมเพิ่ม กบข.</span>
                <strong className="tabular-nums" style={{ color: 'var(--emerald-dark)' }}>
                  +{plan.extraSavingPct}% ({formatTHB(taxDetail.monthlyExtraGrossSaving)} บ./ด.)
                </strong>
              </div>
              <input
                type="range"
                className="clean-slider"
                min={0}
                max={27}
                step={1}
                value={plan.extraSavingPct}
                onChange={(e) => onUpdatePlan({ extraSavingPct: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid-2">
            {/* Left: Official PND 91 Worksheet */}
            <div style={{ overflowX: 'auto' }}>
              <table className="inst-table">
                <thead>
                  <tr>
                    <th>รายการคำนวณภาษี ภ.ง.ด.91</th>
                    <th style={{ textAlign: 'right' }}>จำนวนเงิน (บาท/ปี)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>เงินได้พึงประเมินทั้งปี ({formatTHB(plan.salary)} × 12 เดือน)</td>
                    <td className="tabular-nums" style={{ textAlign: 'right', fontWeight: 600 }}>
                      {formatTHB(taxDetail.annualGrossSalary)}
                    </td>
                  </tr>
                  <tr>
                    <td>หักค่าใช้จ่าย 50% (สูงสุดไม่เกิน 100,000 บาท)</td>
                    <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      -{formatTHB(taxDetail.expenseDeduction)}
                    </td>
                  </tr>
                  <tr>
                    <td>หักค่าลดหย่อนส่วนตัวผู้มีเงินได้</td>
                    <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      -{formatTHB(taxDetail.personalAllowance)}
                    </td>
                  </tr>
                  <tr>
                    <td>หักเงินสะสม กบข. ตามกฎหมาย 3% เดิม</td>
                    <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      -{formatTHB(taxDetail.mandatoryGpfAnnual)}
                    </td>
                  </tr>
                  <tr>
                    <td><strong>เงินได้สุทธิก่อนหักออมเพิ่ม กบข.</strong></td>
                    <td className="tabular-nums" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--royal-blue)' }}>
                      {formatTHB(taxDetail.taxableIncomeBeforeExtra)}
                    </td>
                  </tr>
                  <tr>
                    <td>หักเงินออมเพิ่ม กบข. (+{plan.extraSavingPct}% • เพดานรวมไม่เกิน 500,000 บ.)</td>
                    <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--emerald-dark)', fontWeight: 600 }}>
                      -{formatTHB(taxDetail.extraGpfDeductibleAnnual)}
                    </td>
                  </tr>
                  <tr className="highlight-row">
                    <td>เงินได้สุทธิคงเหลือเพื่อคำนวณภาษี</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>
                      {formatTHB(taxDetail.taxableIncomeAfterExtra)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Right: Exact Tax Saved Summary + Bracket Reference */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, justifyContent: 'space-between' }}>
              <div
                className="surface-card-soft"
                style={{
                  background: taxDetail.extraAnnualTaxSaved > 0 ? 'var(--emerald-bg)' : 'var(--amber-gold-bg)',
                  borderColor: taxDetail.extraAnnualTaxSaved > 0 ? 'var(--emerald-border)' : 'var(--amber-gold-border)',
                  padding: 22,
                }}
              >
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--charcoal)' }}>
                  ภาษีเงินได้ที่ประหยัดได้จริงจากการออมเพิ่ม +{plan.extraSavingPct}%
                </div>
                <div
                  className="hero-number tabular-nums"
                  style={{
                    color: taxDetail.extraAnnualTaxSaved > 0 ? 'var(--emerald-dark)' : '#8A5D00',
                    margin: '6px 0',
                  }}
                >
                  {formatTHB(taxDetail.extraAnnualTaxSaved)} บาท/ปี
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  {taxDetail.isTaxExemptBracket ? (
                    <>
                      เนื่องจากเงินได้สุทธิของคุณ ({formatTHB(taxDetail.taxableIncomeBeforeExtra)} บาท/ปี) ไม่เกิน{' '}
                      <strong>150,000 บาท</strong> จึงได้รับยกเว้นภาษีอยู่แล้ว (0 บาท) ระบบจึงแสดงต้นทุนออมเพิ่มตามจริงวันละ{' '}
                      <strong className="tabular-nums">{formatTHB(taxDetail.dailyExtraNetCost)} บาท</strong> โดยไม่แสดงตัวเลขลดหย่อนภาษีเกินจริง
                    </>
                  ) : (
                    <>
                      เทียบเท่าภาษีที่ลดลงเดือนละ <strong>{formatTHB(taxDetail.extraMonthlyTaxSaved)} บาท</strong>{' '}
                      ทำให้ต้นทุนออมเพิ่มสุทธิออกจากกระเป๋าจริงเหลือเพียงวันละ{' '}
                      <strong className="tabular-nums">{formatTHB(taxDetail.dailyExtraNetCost)} บาท</strong>
                    </>
                  )}
                </div>
              </div>

              <div className="surface-card-soft" style={{ padding: '14px 18px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--charcoal)', marginBottom: 8 }}>
                  ขั้นบันไดอัตราภาษีเงินได้บุคคลธรรมดาที่ใช้คำนวณ
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {THAI_PIT_BRACKETS.map((b) => {
                    const isCurrentTier =
                      taxDetail.taxableIncomeBeforeExtra >= b.min &&
                      taxDetail.taxableIncomeBeforeExtra <= b.upTo;
                    return (
                      <div
                        key={b.labelTh}
                        style={{
                          fontWeight: isCurrentTier ? 700 : 400,
                          color: isCurrentTier ? 'var(--royal-blue)' : 'var(--text-secondary)',
                        }}
                      >
                        {isCurrentTier ? '▸ ' : '• '}
                        {b.labelTh}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
