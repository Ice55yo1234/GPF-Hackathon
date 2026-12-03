import React, { useMemo } from 'react';
import {
  Leaf,
  Sparkles,
  TrendingUp,
  ArrowRight,
  Check,
  BookmarkCheck,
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
  isLoggedIn: boolean;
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
  onSavePlan: () => void;
  onGoToCheatSheet: () => void;
}

export const SimulatorTab: React.FC<SimulatorTabProps> = ({
  isLoggedIn,
  baseZeroExtraInput,
  currentSimInput,
  selectedPlanId,
  salaryRaiseBoosterOn,
  onUpdateSimulator,
  onSelectPlan,
  onSavePlan,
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
      <div className="screen-header" style={{ marginBottom: -8 }}>
        <div>
          <h2 className="screen-title">จำลองอนาคต & เลือกแผน</h2>
          <p className="screen-subtitle">
            วางแผนอัตราเงินออมเพิ่มควบคู่เงินบำนาญราชการ และเลือกแผนการลงทุนที่สอดคล้องกับระยะเวลาเกษียณของคุณ
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={onSavePlan}
        >
          <BookmarkCheck size={17} />
          <span>{isLoggedIn ? 'บันทึกแผนลงบัญชีของฉัน' : 'สมัครสมาชิกเพื่อบันทึกแผนนี้'}</span>
        </button>
      </div>

      {/* 2-Column Layout (Controls / Visual Outcome) */}
      <div className="simulator-grid">
        {/* Left: Controls */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.18rem', color: 'var(--royal-blue)' }}>
              กำหนดสัดส่วนการออมและสิทธิสวัสดิการ
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              โครงสร้างเงิน กบข.: สมาชิกสะสม 3% + รัฐสมทบ 3%{' '}
              {currentSimInput.includeCompensation2Pct ? '+ เงินชดเชย 2%' : ''}
            </p>
          </div>

          {/* Extra Savings Slider 0% - 27% */}
          <div>
            <div className="input-label-row">
              <span className="input-label">อัตราออมเพิ่ม กบข. (0%–27%)</span>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 6 }}>
              <span>ออมเพิ่ม {formatTHB((currentSimInput.currentSalary * currentSimInput.extraSavingsPct) / 100)} บ./เดือน</span>
              <span>ลดหย่อนภาษีได้ ~{formatTHB(simResult.taxImpact.estimatedAnnualTaxSaved)} บ./ปี</span>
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
              background: salaryRaiseBoosterOn ? 'var(--emerald-bg)' : 'var(--amber-gold-bg)',
              borderColor: salaryRaiseBoosterOn ? 'var(--emerald)' : 'var(--amber-gold-border)',
              color: salaryRaiseBoosterOn ? 'var(--emerald-dark)' : '#7A5200',
              padding: '12px 16px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} color={salaryRaiseBoosterOn ? '#059669' : '#D49200'} />
              <span>ออมเพิ่มรอบเงินเดือนขึ้น เม.ย./ต.ค. (+2%)</span>
            </span>
            <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>
              {salaryRaiseBoosterOn ? 'เปิดใช้งานแล้ว' : 'กดเพื่อเพิ่มอัตรา'}
            </span>
          </button>

          {/* Toggle 1: Civil Servant Pension */}
          <div className="control-row">
            <div>
              <div style={{ fontWeight: 600, color: 'var(--charcoal)', fontSize: '0.95rem' }}>
                รวมประมาณการเงินบำนาญราชการ (กรมบัญชีกลาง)
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                ประมาณการในมูลค่าปัจจุบัน {formatTHB(simResult.estimatedGovPensionTodayValue)} บาท/เดือน
              </div>
            </div>
            <label className="switch" aria-label="รวมประมาณการเงินบำนาญราชการ (กรมบัญชีกลาง)">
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
              background: currentSimInput.crisisStressTest ? 'var(--danger-bg)' : 'var(--ice-gray)',
              borderColor: currentSimInput.crisisStressTest ? 'var(--danger-border)' : 'var(--border)',
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: 600,
                  color: currentSimInput.crisisStressTest ? 'var(--danger)' : 'var(--charcoal)',
                  fontSize: '0.95rem',
                }}
              >
                ทดสอบวิกฤตตลาดตก -20%
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                ประเมินความผันผวนก่อนเกษียณของ{currentPlan.shortNameTh}
              </div>
            </div>
            <label className="switch" aria-label="ทดสอบวิกฤตตลาดตก -20%">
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

          {/* Target Monthly Income & Optional 2% Compensation */}
          <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <div className="input-label-row" style={{ marginBottom: 4 }}>
              <span style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--charcoal)' }}>
                เป้าหมายเงินใช้รายเดือนหลังเกษียณ
              </span>
              <strong className="tabular-nums" style={{ color: 'var(--royal-blue)' }}>
                {formatTHB(currentSimInput.monthlyGoal)} บาท
              </strong>
            </div>
            <input
              type="range"
              className="clean-slider"
              min={15000}
              max={90000}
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
                fontSize: '0.88rem',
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

        {/* Right: 2 Large Hero Numbers + 1 Clean Comparison Chart */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 20,
              paddingBottom: 20,
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                เงินใช้รายเดือนหลังเกษียณในมูลค่าปัจจุบัน
              </div>
              <div className="hero-number-lg tabular-nums" style={{ color: 'var(--royal-blue)' }}>
                {formatTHB(simResult.totalProjectedMonthlyTodayValue)}{' '}
                <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>บ./ด.</span>
              </div>
              <div style={{ marginTop: 10 }}>
                {monthlyGainVsBaseline >= 0 ? (
                  <span className="gain-pill tabular-nums">
                    <TrendingUp size={15} />
                    +{formatTHB(monthlyGainVsBaseline)} บาท/เดือน จากสะสมพื้นฐานเดิม
                  </span>
                ) : (
                  <span className="gold-pill tabular-nums">
                    {formatTHB(monthlyGainVsBaseline)} บาท/เดือน จากภาวะตลาดตก
                  </span>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                เป้าหมายที่ตั้งไว้
              </div>
              <div className="hero-number-lg tabular-nums" style={{ color: 'var(--charcoal)' }}>
                {formatTHB(currentSimInput.monthlyGoal)}{' '}
                <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>บ./ด.</span>
              </div>
              <div style={{ marginTop: 10 }}>
                {goalDiff >= 0 ? (
                  <span className="gain-pill tabular-nums">
                    บรรลุเป้าหมาย (+{formatTHB(goalDiff)} บาท/เดือน)
                  </span>
                ) : (
                  <span className="gold-pill tabular-nums">
                    ยังขาดอีก {formatTHB(Math.abs(goalDiff))} บาท/เดือน
                  </span>
                )}
              </div>
            </div>
          </div>

          <ComparisonAreaChart
            baselineTimeline={baselineResult.timeline}
            simulatedTimeline={simResult.timeline}
          />
        </div>
      </div>

      {/* 4 Investment Plan Cards Section */}
      <section id="esg-plans-section">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: 18,
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--charcoal)' }}>
              เลือกแผนการลงทุน กบข. เพื่อความมั่นคงและยั่งยืน
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.96rem', color: 'var(--text-secondary)' }}>
              คลิกเลือกแผนเพื่อคำนวณผลลัพธ์ใหม่และนำไปสร้างโพยตั้งค่าแอปพลิเคชัน My GPF ของคุณ
            </p>
          </div>

          <button
            type="button"
            className="btn btn-royal"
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
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                      marginBottom: 6,
                    }}
                  >
                    <span style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--royal-blue)' }}>
                      {plan.nameTh}
                    </span>
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 999,
                        background: 'var(--ice-gray)',
                        color: 'var(--charcoal)',
                      }}
                    >
                      ผลตอบแทนคาดการณ์ {(plan.annualReturnRate * 100).toFixed(1)}%/ปี
                    </span>
                    {plan.isEsgSustainable && (
                      <span className="esg-pill">
                        <Leaf size={13} />
                        {plan.esgBadgeTh}
                      </span>
                    )}
                  </div>

                  <p style={{ margin: '0 0 8px', fontSize: '0.94rem', color: 'var(--text-secondary)' }}>
                    <strong>เหมาะกับใคร:</strong> {plan.suitableForTh}
                  </p>

                  {row && (
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      เงินใช้รายเดือนหลังเกษียณ:{' '}
                      <strong className="tabular-nums" style={{ color: 'var(--charcoal)' }}>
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
                  <span>{isSelected ? 'เลือกแผนนี้แล้ว' : 'เลือกแผนนี้'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
