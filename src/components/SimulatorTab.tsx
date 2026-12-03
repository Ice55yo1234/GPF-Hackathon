import React, { useMemo } from 'react';
import {
  Leaf,
  Sparkles,
  TrendingUp,
  ArrowRight,
  Check,
} from 'lucide-react';
import { INVESTMENT_PLANS, getPlanById } from '../data/gpfConstants';
import {
  compareInvestmentPlans,
  formatTHB,
  simulateRetirement,
} from '../utils/gpfCalculator';
import type { FinancialInput, InvestmentPlanId } from '../types/lifeshift';
import { ComparisonAreaChart } from './ComparisonAreaChart';

interface SimulatorTabProps {
  baseZeroExtraInput: FinancialInput;
  currentSimInput: FinancialInput;
  selectedPlanId: InvestmentPlanId;
  salaryRaiseBoosterOn: boolean;
  onUpdateSimulator: (patch: {
    extraSavingsPct?: number;
    includeCompensation2Pct?: boolean;
    includeGovPensionEstimate?: boolean;
    crisisStressTest?: boolean;
    salaryRaiseBoosterOn?: boolean;
    monthlyGoal?: number;
  }) => void;
  onSelectPlan: (planId: InvestmentPlanId) => void;
  onGoToCheatSheet: () => void;
}

export const SimulatorTab: React.FC<SimulatorTabProps> = ({
  baseZeroExtraInput,
  currentSimInput,
  selectedPlanId,
  salaryRaiseBoosterOn,
  onUpdateSimulator,
  onSelectPlan,
  onGoToCheatSheet,
}) => {
  const baselineResult = useMemo(
    () => simulateRetirement(baseZeroExtraInput),
    [baseZeroExtraInput]
  );

  const simResult = useMemo(
    () => simulateRetirement(currentSimInput),
    [currentSimInput]
  );

  const planComparisons = useMemo(
    () => compareInvestmentPlans(currentSimInput),
    [currentSimInput]
  );

  const monthlyGainVsBaseline =
    simResult.totalProjectedMonthlyTodayValue -
    baselineResult.totalProjectedMonthlyTodayValue;

  const goalDiff =
    simResult.totalProjectedMonthlyTodayValue - currentSimInput.monthlyGoal;

  const totalMemberPct = 3 + currentSimInput.extraSavingsPct;
  const currentPlan = getPlanById(selectedPlanId);

  const handleToggleRaiseBooster = () => {
    const nextBooster = !salaryRaiseBoosterOn;
    const nextExtra = nextBooster
      ? Math.min(27, currentSimInput.extraSavingsPct + 2)
      : Math.max(0, currentSimInput.extraSavingsPct - 2);
    onUpdateSimulator({
      salaryRaiseBoosterOn: nextBooster,
      extraSavingsPct: nextExtra,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      {/* Top 2-Column Simulator (40% Controls / 60% Visual Outcome) */}
      <div className="simulator-grid">
        {/* Left 40%: Clean Controls */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 23, color: 'var(--navy)' }}>
              ปรับแผนการออมและสวัสดิการ
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 15, color: 'var(--text-secondary)' }}>
              กติกา กบข. จริง: สะสมพื้นฐาน 3% + รัฐสมทบ 3%{' '}
              {currentSimInput.includeCompensation2Pct ? '+ เงินชดเชย 2%' : ''}
            </p>
          </div>

          {/* Extra Savings Slider 0% - 27% */}
          <div>
            <div className="input-label-row">
              <span className="input-label">อัตราออมเพิ่ม กบข. (สูงสุด 27%)</span>
              <span className="input-value-pill tabular-nums" style={{ color: 'var(--emerald-dark)' }}>
                +{currentSimInput.extraSavingsPct}% (รวม {totalMemberPct}%)
              </span>
            </div>
            <input
              type="range"
              className="clean-slider"
              min={0}
              max={27}
              step={1}
              value={currentSimInput.extraSavingsPct}
              onChange={(e) =>
                onUpdateSimulator({ extraSavingsPct: Number(e.target.value) })
              }
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'var(--text-muted)', marginTop: 6 }}>
              <span>ออมเพิ่ม {formatTHB((currentSimInput.currentSalary * currentSimInput.extraSavingsPct) / 100)} บ./เดือน</span>
              <span>ประหยัดภาษี ~{formatTHB(simResult.taxImpact.estimatedAnnualTaxSaved)} บ./ปี</span>
            </div>
          </div>

          {/* 1-Click Salary-Raise Booster (+2%) */}
          <button
            type="button"
            onClick={handleToggleRaiseBooster}
            className="btn"
            style={{
              width: '100%',
              justifyContent: 'space-between',
              background: salaryRaiseBoosterOn ? 'var(--emerald-bg)' : 'var(--off-white)',
              borderColor: salaryRaiseBoosterOn ? 'var(--emerald)' : 'var(--border-strong)',
              color: salaryRaiseBoosterOn ? 'var(--emerald-dark)' : 'var(--navy)',
              padding: '13px 16px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} color={salaryRaiseBoosterOn ? '#059669' : '#C6A66B'} />
              <span>รอบเงินเดือนขึ้น เม.ย./ต.ค. (+2%)</span>
            </span>
            <span style={{ fontSize: 13.5, fontWeight: 700 }}>
              {salaryRaiseBoosterOn ? 'เปิดใช้งานแล้ว' : 'กดเพื่อเร่งออม'}
            </span>
          </button>

          {/* Toggle 1: Civil Servant Pension */}
          <div className="control-row">
            <div>
              <div style={{ fontWeight: 600, color: 'var(--navy)', fontSize: 15.5 }}>
                รวมเงินบำนาญราชการ (กรมบัญชีกลาง)
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                คาดการณ์ ~{formatTHB(simResult.estimatedGovPensionTodayValue)} บาท/เดือนในค่าเงินวันนี้
              </div>
            </div>
            <label className="switch" aria-label="รวมเงินบำนาญราชการ (กรมบัญชีกลาง)">
              <input
                type="checkbox"
                checked={currentSimInput.includeGovPensionEstimate}
                onChange={(e) =>
                  onUpdateSimulator({ includeGovPensionEstimate: e.target.checked })
                }
              />
              <span className="switch-track" />
            </label>
          </div>

          {/* Toggle 2: Crisis Stress Test (-20%) */}
          <div
            className="control-row"
            style={{
              background: currentSimInput.crisisStressTest ? 'var(--danger-bg)' : 'var(--off-white)',
              borderColor: currentSimInput.crisisStressTest ? 'var(--danger-border)' : 'var(--border)',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, color: currentSimInput.crisisStressTest ? 'var(--danger)' : 'var(--navy)', fontSize: 15.5 }}>
                จำลองวิกฤตตลาดตก -20%
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                ทดสอบแรงกระแทกก่อนเกษียณของ{currentPlan.shortNameTh}
              </div>
            </div>
            <label className="switch" aria-label="จำลองวิกฤตตลาดตก -20%">
              <input
                type="checkbox"
                checked={currentSimInput.crisisStressTest}
                onChange={(e) =>
                  onUpdateSimulator({ crisisStressTest: e.target.checked })
                }
              />
              <span className="switch-track" />
            </label>
          </div>

          {/* Optional 2% Gov Compensation + Target Monthly Income */}
          <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <div className="input-label-row" style={{ marginBottom: 4 }}>
              <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--navy)' }}>
                เป้าหมายเงินใช้รายเดือนหลังเกษียณ
              </span>
              <strong className="tabular-nums" style={{ color: 'var(--navy)' }}>
                {formatTHB(currentSimInput.monthlyGoal)} บาท
              </strong>
            </div>
            <input
              type="range"
              className="clean-slider"
              min={15000}
              max={80000}
              step={1000}
              value={currentSimInput.monthlyGoal}
              onChange={(e) =>
                onUpdateSimulator({ monthlyGoal: Number(e.target.value) })
              }
            />

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 12,
                fontSize: 14.5,
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={currentSimInput.includeCompensation2Pct}
                onChange={(e) =>
                  onUpdateSimulator({ includeCompensation2Pct: e.target.checked })
                }
              />
              <span>รับสิทธิเงินชดเชยภาครัฐ 2% เข้ากองทุน กบข.</span>
            </label>
          </div>
        </div>

        {/* Right 60%: Visual Outcome (ONLY 2 Hero Numbers + 1 Clean Area Chart) */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 20,
              paddingBottom: 22,
              borderBottom: '1px solid var(--border)',
            }}
          >
            {/* Hero 1: Monthly Retirement Income in Today's Value */}
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                เงินใช้รายเดือนหลังเกษียณในค่าเงินวันนี้
              </div>
              <div className="hero-number-lg tabular-nums" style={{ color: 'var(--navy)' }}>
                {formatTHB(simResult.totalProjectedMonthlyTodayValue)} <span style={{ fontSize: 22, fontWeight: 600 }}>บ./ด.</span>
              </div>
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {monthlyGainVsBaseline >= 0 ? (
                  <span className="gain-pill tabular-nums">
                    <TrendingUp size={15} />
                    +{formatTHB(monthlyGainVsBaseline)} บาท/เดือน จากเส้นทางเดิม
                  </span>
                ) : (
                  <span className="gold-pill tabular-nums">
                    {formatTHB(monthlyGainVsBaseline)} บาท/เดือน จากวิกฤตจำลอง
                  </span>
                )}
              </div>
            </div>

            {/* Hero 2: Target Goal */}
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                เป้าหมายที่ตั้งไว้
              </div>
              <div className="hero-number-lg tabular-nums" style={{ color: 'var(--muted-blue)' }}>
                {formatTHB(currentSimInput.monthlyGoal)} <span style={{ fontSize: 22, fontWeight: 600 }}>บ./ด.</span>
              </div>
              <div style={{ marginTop: 10 }}>
                {goalDiff >= 0 ? (
                  <span className="gain-pill tabular-nums">
                    เพียงพอและมีเงินสำรองเกิน +{formatTHB(goalDiff)} บาท/เดือน
                  </span>
                ) : (
                  <span className="gold-pill tabular-nums">
                    ยังขาดอีก {formatTHB(Math.abs(goalDiff))} บาท/เดือน
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 1 Clean Comparison Area Chart */}
          <ComparisonAreaChart
            baselineTimeline={baselineResult.timeline}
            simulatedTimeline={simResult.timeline}
          />
        </div>
      </div>

      {/* 4 Spacious Investment Plan Cards */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, color: 'var(--navy)' }}>
              เลือกแผนการลงทุน กบข. ที่เหมาะกับจังหวะชีวิตของคุณ
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 15.5, color: 'var(--text-secondary)' }}>
              คลิกเลือกแผนเพื่อปรับเส้นกราฟด้านบนและนำไปสร้างโพยตั้งค่าแอป My GPF ทันที
            </p>
          </div>

          <button
            type="button"
            className="btn btn-navy"
            onClick={onGoToCheatSheet}
          >
            <span>ไปดูโพยตั้งค่า My GPF</span>
            <ArrowRight size={18} />
          </button>
        </div>

        <div className="plan-cards-grid">
          {INVESTMENT_PLANS.map((plan) => {
            const isSelected = plan.id === selectedPlanId;
            const row = planComparisons.find((item) => item.plan.id === plan.id);
            return (
              <div
                key={plan.id}
                className={`plan-card ${isSelected ? 'selected' : ''}`}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span style={{ fontSize: 19, fontWeight: 700, color: 'var(--navy)' }}>
                      {plan.nameTh}
                    </span>
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        padding: '2px 10px',
                        borderRadius: 999,
                        background: 'var(--ice-gray)',
                        color: 'var(--navy)',
                      }}
                    >
                      เฉลี่ยสมมติ {(plan.annualReturnRate * 100).toFixed(1)}%/ปี
                    </span>
                    {plan.isEsgSustainable && (
                      <span className="esg-pill">
                        <Leaf size={13} />
                        {plan.esgBadgeTh}
                      </span>
                    )}
                  </div>

                  <p style={{ margin: '0 0 8px', fontSize: 15.5, color: 'var(--text-secondary)' }}>
                    <strong>เหมาะกับใคร:</strong> {plan.suitableForTh}
                  </p>

                  {row && (
                    <div style={{ fontSize: 14.5, color: 'var(--text-muted)' }}>
                      คาดการณ์เงินใช้หลังเกษียณ:{' '}
                      <strong className="tabular-nums" style={{ color: 'var(--navy)' }}>
                        {formatTHB(row.totalProjectedMonthlyTodayValue)} บาท/เดือน
                      </strong>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan(plan.id)}
                  className={`btn ${isSelected ? 'btn-emerald' : 'btn-outline'}`}
                  style={{ flexShrink: 0 }}
                >
                  {isSelected && <Check size={17} />}
                  <span>{isSelected ? 'แผนที่เลือกอยู่' : 'เลือกแผนนี้'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
