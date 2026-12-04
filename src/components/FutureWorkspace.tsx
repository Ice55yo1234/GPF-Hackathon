import React, { useMemo } from 'react';
import {
  Landmark,
  Sparkles,
  TrendingUp,
  ShieldAlert,
  Target,
  ArrowRight,
  BookmarkCheck,
} from 'lucide-react';
import { getPlanById } from '../data/gpfConstants';
import {
  formatCompactTHB,
  formatTHB,
  simulateRetirement,
} from '../utils/gpfCalculator';
import type {
  FinancialInput,
  PersonalPlanData,
} from '../types/lifeshift';
import { ComparisonAreaChart } from './ComparisonAreaChart';

interface FutureWorkspaceProps {
  isLoggedIn: boolean;
  plan: PersonalPlanData;
  baseZeroExtraInput: FinancialInput;
  currentSimInput: FinancialInput;
  salaryRaiseBoosterOn: boolean;
  onUpdatePlan: (patch: Partial<PersonalPlanData>) => void;
  onToggleCrisis: (enabled: boolean) => void;
  onToggleSalaryBooster: () => void;
  onSavePlan: () => void;
  onGoToInvest: () => void;
}

export const FutureWorkspace: React.FC<FutureWorkspaceProps> = ({
  isLoggedIn,
  plan,
  baseZeroExtraInput,
  currentSimInput,
  salaryRaiseBoosterOn,
  onUpdatePlan,
  onToggleCrisis,
  onToggleSalaryBooster,
  onSavePlan,
  onGoToInvest,
}) => {
  const baselineResult = useMemo(
    () => simulateRetirement(baseZeroExtraInput),
    [baseZeroExtraInput]
  );

  const simResult = useMemo(
    () => simulateRetirement(currentSimInput),
    [currentSimInput]
  );

  const normalNoCrisisResult = useMemo(
    () => simulateRetirement({ ...currentSimInput, crisisStressTest: false }),
    [currentSimInput]
  );

  const stressedResult = useMemo(
    () => simulateRetirement({ ...currentSimInput, crisisStressTest: true }),
    [currentSimInput]
  );

  const activePlan = getPlanById(plan.selectedPlan);
  const totalMemberPct = 3 + plan.extraSavingPct;

  const pensionToday = simResult.estimatedGovPensionTodayValue;
  const gpfMonthlyToday = simResult.monthlyDrawdownTodayValue;
  const totalMonthlyToday = simResult.totalProjectedMonthlyTodayValue;

  const stackMax = Math.max(totalMonthlyToday, plan.targetRetirementIncome, 1);
  const pensionWidthPct = plan.includeGovPensionEstimate
    ? (pensionToday / stackMax) * 100
    : 0;
  const gpfWidthPct = (gpfMonthlyToday / stackMax) * 100;

  const monthlyGainVsBaseline =
    totalMonthlyToday - baselineResult.totalProjectedMonthlyTodayValue;

  return (
    <div className="main-workspace">
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        <div className="section-heading-bar" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="screen-title">จำลองอนาคตและเงินบำนาญราชการ (กรมบัญชีกลาง + กบข.)</h1>
            <p className="screen-subtitle">
              คำนวณเงินบำนาญรายเดือนตามอายุราชการจริงซ้อนทับกับเงินรายเดือนจาก กบข. พร้อมทดสอบความผันผวนของตลาดก่อนเกษียณ
            </p>
          </div>
          <button type="button" className="btn btn-outline" onClick={onSavePlan}>
            <BookmarkCheck size={17} />
            <span>{isLoggedIn ? 'บันทึกแผนลงบัญชีสมาชิก' : 'ลงทะเบียนเพื่อบันทึกแผน'}</span>
          </button>
        </div>

        {/* Section 1: Pension + GPF Unified Simulator */}
        <section id="section-pension-sim" className="simulator-grid">
          {/* Left Controls */}
          <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h2 style={{ margin: 0, fontSize: '1.18rem', color: 'var(--royal-blue)' }}>
              1. ข้อมูลอายุราชการและสัดส่วนการออม
            </h2>

            <div className="grid-2" style={{ gap: 12 }}>
              <div>
                <label className="input-label" htmlFor="ft-age" style={{ display: 'block', marginBottom: 5 }}>
                  อายุปัจจุบัน (ปี)
                </label>
                <input
                  id="ft-age"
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
                <label className="input-label" htmlFor="ft-service" style={{ display: 'block', marginBottom: 5 }}>
                  อายุราชการปัจจุบัน (ปี)
                </label>
                <input
                  id="ft-service"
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
            </div>

            <div className="surface-card-soft" style={{ padding: '11px 14px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              อายุราชการรวม ณ อายุ 60 ปี = <strong style={{ color: 'var(--royal-blue)' }}>{simResult.projectedServiceYears} ปี</strong>{' '}
              • สูตรบำนาญ ({simResult.projectedServiceYears} ÷ 50) ={' '}
              <strong>
                {simResult.pensionRatioPct}% ของเงินเดือนเฉลี่ย 60 เดือนสุดท้าย
                {simResult.isPensionCappedAt70 ? ' (จำกัดเพดานสูงสุด 70%)' : ''}
              </strong>
            </div>

            {/* Extra Savings Slider */}
            <div>
              <div className="input-label-row">
                <span className="input-label">อัตราออมเพิ่ม กบข. (0%–27%)</span>
                <span className="input-value-pill tabular-nums" style={{ color: 'var(--emerald-dark)' }}>
                  +{plan.extraSavingPct}% (สะสมรวม {totalMemberPct}%)
                </span>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 5 }}>
                <span>ยอดออมเพิ่ม {formatTHB(simResult.taxImpact.monthlyExtraGrossSaving)} บ./ด.</span>
                <span>ประหยัดภาษีออมเพิ่ม {formatTHB(simResult.taxImpact.extraAnnualTaxSaved)} บ./ปี</span>
              </div>
            </div>

            {/* 1-Click Salary Raise Booster */}
            <button
              type="button"
              onClick={onToggleSalaryBooster}
              className="btn"
              style={{
                width: '100%',
                justifyContent: 'space-between',
                background: salaryRaiseBoosterOn ? 'var(--emerald-bg)' : 'var(--amber-gold-bg)',
                borderColor: salaryRaiseBoosterOn ? 'var(--emerald)' : 'var(--amber-gold-border)',
                color: salaryRaiseBoosterOn ? 'var(--emerald-dark)' : '#7A5200',
                padding: '11px 15px',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={17} color={salaryRaiseBoosterOn ? '#059669' : '#D49200'} />
                <span>ออมเพิ่มรอบเงินเดือนขึ้น เม.ย./ต.ค. (+2%)</span>
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                {salaryRaiseBoosterOn ? 'เปิดใช้งานแล้ว' : 'กดเพื่อเร่งออม'}
              </span>
            </button>

            {/* Toggle Civil Servant Pension */}
            <div className="control-row">
              <div>
                <div style={{ fontWeight: 700, color: 'var(--charcoal)', fontSize: '0.94rem' }}>
                  รวมประมาณการเงินบำนาญราชการ
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  สูตรกรมบัญชีกลาง (เฉลี่ย 60 เดือนสุดท้าย × อายุราชการ ÷ 50 เพดาน 70%)
                </div>
              </div>
              <label className="switch" aria-label="รวมประมาณการเงินบำนาญราชการ">
                <input
                  type="checkbox"
                  checked={plan.includeGovPensionEstimate}
                  onChange={(e) =>
                    onUpdatePlan({ includeGovPensionEstimate: e.target.checked })
                  }
                />
                <span className="switch-track" />
              </label>
            </div>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.88rem',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={plan.includeCompensation2Pct}
                onChange={(e) =>
                  onUpdatePlan({ includeCompensation2Pct: e.target.checked })
                }
              />
              <span>รับสิทธิเงินชดเชยภาครัฐ 2% เข้าบัญชี กบข. (รวมสมทบรัฐ 3% + ชดเชย 2%)</span>
            </label>
          </div>

          {/* Right Outcome: Stacked Pension + GPF Visual + Comparison Chart */}
          <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 20 }}>
              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  รายได้รวมต่อเดือนหลังเกษียณ (มูลค่าปัจจุบัน)
                </div>
                <div className="hero-number-lg tabular-nums" style={{ color: 'var(--royal-blue)' }}>
                  {formatTHB(totalMonthlyToday)} <span style={{ fontSize: '1.15rem' }}>บ./ด.</span>
                </div>
                <div style={{ marginTop: 8 }}>
                  {monthlyGainVsBaseline >= 0 ? (
                    <span className="gain-pill tabular-nums">
                      <TrendingUp size={14} />
                      +{formatTHB(monthlyGainVsBaseline)} บ./ด. เทียบสะสมพื้นฐาน
                    </span>
                  ) : (
                    <span className="gold-pill tabular-nums">
                      {formatTHB(monthlyGainVsBaseline)} บ./ด. จากวิกฤตตลาดจำลอง
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  เป้าหมายรายได้หลังเกษียณที่ตั้งไว้
                </div>
                <div className="hero-number-lg tabular-nums" style={{ color: 'var(--charcoal)' }}>
                  {formatTHB(plan.targetRetirementIncome)} <span style={{ fontSize: '1.15rem' }}>บ./ด.</span>
                </div>
                <div style={{ marginTop: 8 }}>
                  {simResult.monthlyGap === 0 ? (
                    <span className="gain-pill tabular-nums">
                      เกินเป้าหมาย +{formatTHB(simResult.monthlySurplus)} บาท/เดือน
                    </span>
                  ) : (
                    <span className="gold-pill tabular-nums">
                      ยังขาดอีก {formatTHB(simResult.monthlyGap)} บาท/เดือน
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Stacked Visual Breakdown: Pension + GPF */}
            <div className="surface-card-soft" style={{ padding: '16px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: '0.9rem', flexWrap: 'wrap', gap: 8 }}>
                <strong style={{ color: 'var(--charcoal)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Landmark size={16} color="#0B4F9F" />
                  องค์ประกอบรายได้รายเดือนเมื่อเกษียณ (ในมูลค่าเงินปัจจุบัน)
                </strong>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  ยอดอนาคต ณ อายุ 60 ก่อนปรับเงินเฟ้อ: {formatTHB(simResult.totalProjectedMonthlyNominal)} บ./ด.
                </span>
              </div>

              <div className="pension-stack-bar">
                {plan.includeGovPensionEstimate && pensionWidthPct > 0 && (
                  <div
                    className="pension-seg-gov tabular-nums"
                    style={{ width: `${pensionWidthPct}%` }}
                  >
                    {pensionWidthPct >= 18 ? `บำนาญ ${formatTHB(pensionToday)} บ.` : ''}
                  </div>
                )}
                <div
                  className="pension-seg-gpf tabular-nums"
                  style={{ width: `${gpfWidthPct}%` }}
                >
                  {gpfWidthPct >= 18 ? `กบข. ${formatTHB(gpfMonthlyToday)} บ.` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: '0.86rem', flexWrap: 'wrap', gap: 10 }}>
                <span style={{ color: 'var(--royal-blue)', fontWeight: 700 }}>
                  ■ เงินบำนาญรายเดือน (กรมบัญชีกลาง):{' '}
                  {plan.includeGovPensionEstimate
                    ? `${formatTHB(pensionToday)} บาท/เดือน (${simResult.pensionRatioPct}% ของฐานเฉลี่ย 60 ด.)`
                    : 'ไม่ได้เปิดรวมในแผน'}
                </span>
                <span style={{ color: 'var(--emerald-dark)', fontWeight: 700 }}>
                  ■ เงินรายเดือนจากกองทุน กบข.: +{formatTHB(gpfMonthlyToday)} บาท/เดือน (จากเงินก้อน {formatCompactTHB(simResult.totalProjectedFund)})
                </span>
              </div>
            </div>

            <ComparisonAreaChart
              baselineTimeline={baselineResult.timeline}
              simulatedTimeline={simResult.timeline}
            />
          </div>
        </section>

        {/* Section 2 & 3: Target Retirement Income Slider + Crisis Stress Test (-20%) */}
        <div className="grid-2">
          {/* Interactive Target Retirement Income Slider */}
          <section id="section-target-goal" className="surface-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Target size={20} color="#0B4F9F" />
              <h2 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--charcoal)' }}>
                2. ปรับเป้าหมายรายได้หลังเกษียณ
              </h2>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              กำหนดค่าใช้จ่ายรายเดือนที่ต้องการใช้จริงหลังอายุ 60 ปี (ในมูลค่าเงินปัจจุบัน 15,000 – 100,000 บาท/เดือน)
            </p>

            <div className="input-block">
              <div className="input-label-row">
                <label className="input-label" htmlFor="ft-goal-num">เป้าหมายรายได้ต่อเดือน</label>
                <span className="input-value-pill tabular-nums">
                  {formatTHB(plan.targetRetirementIncome)} บาท/เดือน
                </span>
              </div>
              <input
                id="ft-goal-num"
                type="number"
                className="text-input tabular-nums"
                min={15000}
                max={100000}
                step={1000}
                value={plan.targetRetirementIncome}
                onChange={(e) =>
                  onUpdatePlan({
                    targetRetirementIncome: Math.max(
                      15000,
                      Math.min(100000, Number(e.target.value) || 35000)
                    ),
                  })
                }
              />
              <input
                type="range"
                className="clean-slider"
                min={15000}
                max={100000}
                step={1000}
                value={plan.targetRetirementIncome}
                onChange={(e) =>
                  onUpdatePlan({ targetRetirementIncome: Number(e.target.value) })
                }
              />
            </div>

            <div
              className="surface-card-soft"
              style={{
                background: simResult.monthlyGap === 0 ? 'var(--emerald-bg)' : 'var(--amber-gold-bg)',
                borderColor: simResult.monthlyGap === 0 ? 'var(--emerald-border)' : 'var(--amber-gold-border)',
              }}
            >
              {simResult.monthlyGap === 0 ? (
                <div style={{ fontWeight: 700, color: 'var(--emerald-dark)' }}>
                  สถานะ: เพียงพอและมีเงินสำรองเกินเป้าหมาย +{formatTHB(simResult.monthlySurplus)} บาท/เดือน (ความพร้อม {Math.round(simResult.fundingRatioPercent)}%)
                </div>
              ) : (
                <div style={{ fontWeight: 700, color: '#8A5D00' }}>
                  สถานะ: ยังขาดอีก {formatTHB(simResult.monthlyGap)} บาท/เดือน — แนะนำออมเพิ่มอีก +{simResult.requiredExtraSavingsPct.toFixed(1)}% ({formatTHB(simResult.requiredExtraMonthlyTHB)} บ./ด.) เพื่อบรรลุเป้าหมาย 100%
                </div>
              )}
            </div>
          </section>

          {/* Crisis Stress Test (-20%) */}
          <section id="section-crisis-test" className="surface-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldAlert size={20} color={currentSimInput.crisisStressTest ? '#DC2626' : '#0B4F9F'} />
                  <h2 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--charcoal)' }}>
                    3. ทดสอบวิกฤตตลาดผันผวน -20%
                  </h2>
                </div>
                <label className="switch" aria-label="ทดสอบวิกฤตตลาดผันผวน -20%">
                  <input
                    type="checkbox"
                    checked={currentSimInput.crisisStressTest}
                    onChange={(e) => onToggleCrisis(e.target.checked)}
                  />
                  <span className="switch-track" />
                </label>
              </div>

              <p style={{ margin: '0 0 16px', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                จำลองเหตุการณ์ตลาดตราสารทุนปรับตัวลดลงรุนแรง 20% ในช่วง 3 ปีก่อนเกษียณ เพื่อตรวจสอบความทนทานของ{activePlan.nameTh}
              </p>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="surface-card-soft">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>ภาวะตลาดปกติ</div>
                  <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--royal-blue)' }}>
                    {formatCompactTHB(normalNoCrisisResult.totalProjectedFund)}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    รายได้รวม {formatTHB(normalNoCrisisResult.totalProjectedMonthlyTodayValue)} บ./ด.
                  </div>
                </div>

                <div
                  className="surface-card-soft"
                  style={{
                    background: currentSimInput.crisisStressTest ? 'var(--danger-bg)' : 'var(--slate-bg)',
                    borderColor: currentSimInput.crisisStressTest ? 'var(--danger-border)' : 'var(--border)',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>กรณีเกิดวิกฤตตลาด -20%</div>
                  <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--danger)' }}>
                    {formatCompactTHB(stressedResult.totalProjectedFund)}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    รายได้รวม {formatTHB(stressedResult.totalProjectedMonthlyTodayValue)} บ./ด.
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-royal"
              style={{ marginTop: 16, width: '100%' }}
              onClick={onGoToInvest}
            >
              <span>เปรียบเทียบแผนการลงทุนและระดับความเสี่ยงทั้ง 4 แผน</span>
              <ArrowRight size={17} />
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
