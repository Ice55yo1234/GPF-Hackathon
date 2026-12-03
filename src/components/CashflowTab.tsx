import React, { useMemo } from 'react';
import { ArrowRight, ShieldCheck, Scale, BookmarkCheck } from 'lucide-react';
import {
  formatTHB,
  solveCashflowAndDebtComparison,
} from '../utils/gpfCalculator';

interface CashflowTabProps {
  isLoggedIn: boolean;
  age: number;
  salary: number;
  monthlyExpense: number;
  coopDebtRate: number;
  currentGpfBalance: number;
  planAnnualReturnRate: number;
  onUpdateFields: (patch: {
    age?: number;
    salary?: number;
    monthlyExpense?: number;
    coopDebtRate?: number;
    currentGpfBalance?: number;
  }) => void;
  onApplyToSimulator: (recommendedExtraPct: number) => void;
  onSavePlan: () => void;
}

export const CashflowTab: React.FC<CashflowTabProps> = ({
  isLoggedIn,
  age,
  salary,
  monthlyExpense,
  coopDebtRate,
  currentGpfBalance,
  planAnnualReturnRate,
  onUpdateFields,
  onApplyToSimulator,
  onSavePlan,
}) => {
  const yearsToRetire = Math.max(1, 60 - age);

  const solver = useMemo(
    () =>
      solveCashflowAndDebtComparison({
        salary,
        monthlyExpense,
        coopDebtRatePct: coopDebtRate,
        planAnnualReturnRate,
        yearsToRetire,
      }),
    [salary, monthlyExpense, coopDebtRate, planAnnualReturnRate, yearsToRetire]
  );

  const maxBarRate = Math.max(solver.coopAnnualRatePct, solver.gpfEffectiveAnnualPct, 8);
  const coopBarWidth = Math.min(100, (solver.coopAnnualRatePct / maxBarRate) * 100);
  const gpfBarWidth = Math.min(100, (solver.gpfEffectiveAnnualPct / maxBarRate) * 100);

  return (
    <div>
      <div className="screen-header">
        <div>
          <h2 className="screen-title">เช็กความไหววันนี้</h2>
          <p className="screen-subtitle">
            กรอกรายรับและภาระจริงของคุณเพื่อหาเพดานออมเพิ่ม กบข. ที่ปลอดภัยต่อสภาพคล่องรายเดือน พร้อมเทียบความคุ้มค่ากับหนี้สหกรณ์
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={onSavePlan}
        >
          <BookmarkCheck size={17} />
          <span>{isLoggedIn ? 'บันทึกข้อมูลลงบัญชีของฉัน' : 'สมัครสมาชิกเพื่อบันทึกข้อมูลนี้'}</span>
        </button>
      </div>

      <div className="solver-grid">
        {/* Left Panel: Personal Real Inputs */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.18rem', color: 'var(--royal-blue)' }}>
              กรอกข้อมูลรายรับและภาระปัจจุบันของคุณ
            </h3>

            {/* 1. Salary */}
            <div className="input-block">
              <div className="input-label-row">
                <label className="input-label" htmlFor="cf-salary">เงินเดือนปัจจุบัน</label>
                <span className="input-value-pill tabular-nums">{formatTHB(salary)} บาท</span>
              </div>
              <input
                id="cf-salary"
                type="number"
                className="text-input tabular-nums"
                min={10000}
                max={250000}
                step={500}
                value={salary}
                onChange={(e) => onUpdateFields({ salary: Math.max(0, Number(e.target.value) || 0) })}
              />
              <input
                type="range"
                className="clean-slider"
                min={15000}
                max={120000}
                step={500}
                value={Math.min(120000, salary)}
                onChange={(e) => onUpdateFields({ salary: Number(e.target.value) })}
              />
            </div>

            {/* 2. Monthly Expense & Debt */}
            <div className="input-block">
              <div className="input-label-row">
                <label className="input-label" htmlFor="cf-expense">ภาระค่าใช้จ่ายและหนี้ต่อเดือน</label>
                <span className="input-value-pill tabular-nums">{formatTHB(monthlyExpense)} บาท</span>
              </div>
              <input
                id="cf-expense"
                type="number"
                className="text-input tabular-nums"
                min={0}
                max={250000}
                step={500}
                value={monthlyExpense}
                onChange={(e) =>
                  onUpdateFields({ monthlyExpense: Math.max(0, Number(e.target.value) || 0) })
                }
              />
              <input
                type="range"
                className="clean-slider"
                min={5000}
                max={Math.max(30000, salary)}
                step={500}
                value={Math.min(Math.max(30000, salary), monthlyExpense)}
                onChange={(e) => onUpdateFields({ monthlyExpense: Number(e.target.value) })}
              />
            </div>

            {/* 3. Cooperative Loan Interest Rate */}
            <div className="input-block" style={{ marginBottom: 24 }}>
              <div className="input-label-row">
                <label className="input-label" htmlFor="cf-coop">ดอกเบี้ยหนี้สหกรณ์ต่อปี</label>
                <span className="input-value-pill tabular-nums">{coopDebtRate.toFixed(1)}%</span>
              </div>
              <input
                id="cf-coop"
                type="range"
                className="clean-slider"
                min={0}
                max={12}
                step={0.1}
                value={coopDebtRate}
                onChange={(e) => onUpdateFields({ coopDebtRate: Number(e.target.value) })}
              />
              <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 6 }}>
                ปรับเป็น 0% หากปัจจุบันไม่มีภาระหนี้สหกรณ์ออมทรัพย์
              </div>
            </div>
          </div>

          {/* Age & Current GPF Balance */}
          <div
            style={{
              paddingTop: 18,
              borderTop: '1px solid var(--border)',
              display: 'grid',
              gridTemplateColumns: '1fr 1.4fr',
              gap: 14,
            }}
          >
            <div>
              <label
                htmlFor="cf-age"
                style={{
                  display: 'block',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 5,
                }}
              >
                อายุปัจจุบัน (ปี)
              </label>
              <input
                id="cf-age"
                type="number"
                className="text-input tabular-nums"
                style={{ padding: '9px 12px' }}
                min={18}
                max={59}
                value={age}
                onChange={(e) =>
                  onUpdateFields({ age: Math.max(18, Math.min(59, Number(e.target.value) || 35)) })
                }
              />
            </div>
            <div>
              <label
                htmlFor="cf-bal"
                style={{
                  display: 'block',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 5,
                }}
              >
                ยอดเงินสะสม กบข. ปัจจุบัน (บาท)
              </label>
              <input
                id="cf-bal"
                type="number"
                className="text-input tabular-nums"
                style={{ padding: '9px 12px' }}
                min={0}
                step={10000}
                value={currentGpfBalance}
                onChange={(e) =>
                  onUpdateFields({ currentGpfBalance: Math.max(0, Number(e.target.value) || 0) })
                }
              />
            </div>
          </div>
        </div>

        {/* Right Panel: Instant Practical Answer */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* Safe-to-Save Card */}
          <div className="surface-card-royal">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 12,
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  color: '#FFE08A',
                }}
              >
                <ShieldCheck size={19} color="#F2A900" />
                เพดานออมเพิ่มที่ปลอดภัยสำหรับคุณ
              </span>
              <span
                style={{
                  padding: '4px 12px',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.16)',
                  color: '#FFFFFF',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                }}
              >
                ฐานภาษี {solver.marginalTaxRatePct}% • รัฐสมทบพื้นฐาน {formatTHB(solver.govBaseMonthlyMatchTHB)} บ./ด.
              </span>
            </div>

            {solver.recommendedExtraPct > 0 ? (
              <>
                <div className="hero-number tabular-nums" style={{ color: '#FFFFFF', marginBottom: 10 }}>
                  ออมเพิ่ม {solver.recommendedExtraPct}% จ่ายจริงวันละ {formatTHB(solver.dailyNetCostTHB)} บาท
                </div>
                <p style={{ margin: 0, fontSize: '1.02rem', color: 'rgba(255, 255, 255, 0.92)' }}>
                  ไม่กระทบเงินใช้จ่ายรายเดือน คิดเป็นต้นทุนสุทธิหลังหักลดหย่อนภาษีเพียงเดือนละ{' '}
                  <strong className="tabular-nums">{formatTHB(solver.extraNetMonthlyCostTHB)} บาท</strong>{' '}
                  และยังเหลือเงินสดสำรองคล่องตัวอีกเดือนละ{' '}
                  <strong className="tabular-nums">{formatTHB(solver.remainingSafetyBufferTHB)} บาท</strong>
                </p>
              </>
            ) : (
              <>
                <div className="hero-number tabular-nums" style={{ color: '#FFE08A', marginBottom: 10, fontSize: '1.9rem' }}>
                  คงสะสมพื้นฐาน 3% เพื่อรับเงินสมทบรัฐไปก่อน
                </div>
                <p style={{ margin: 0, fontSize: '0.98rem', color: 'rgba(255, 255, 255, 0.9)' }}>
                  ภาระรายเดือนใกล้เคียงกับรายรับสุทธิ แนะนำรักษาสภาพคล่องและรับเงินสมทบภาครัฐ 3% ({formatTHB(solver.govBaseMonthlyMatchTHB)} บาท/เดือน) ไว้ก่อน แล้วค่อยเริ่มออมเพิ่มในรอบปรับเงินเดือน
                </p>
              </>
            )}
          </div>

          {/* 2-Bar Comparison: Coop Debt vs GPF Extra Savings */}
          <div
            className="surface-card"
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 18,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Scale size={20} color="#0B4F9F" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--charcoal)' }}>
                  เปรียบเทียบความคุ้มค่า: โปะหนี้สหกรณ์ vs ออมเพิ่ม กบข.
                </h3>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.96rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                    โปะหนี้สหกรณ์ (ประหยัดดอกเบี้ยเงินกู้แน่นอน)
                  </span>
                  <strong className="tabular-nums" style={{ color: 'var(--charcoal)' }}>
                    {solver.coopAnnualRatePct.toFixed(1)}% ต่อปี
                  </strong>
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

              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.96rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--royal-blue)' }}>
                    ออมเพิ่ม กบข. (ลดหย่อนภาษี + ฐานสมทบรัฐ 3% + ดอกเบี้ยทบต้น)
                  </span>
                  <strong className="tabular-nums" style={{ color: 'var(--emerald-dark)' }}>
                    {solver.gpfEffectiveAnnualPct.toFixed(1)}% ต่อปี
                  </strong>
                </div>
                <div className="compare-bar-track">
                  <div
                    className="compare-bar-fill"
                    style={{
                      width: `${Math.max(6, gpfBarWidth)}%`,
                      background: 'var(--emerald)',
                    }}
                  />
                </div>
              </div>

              <div className="surface-card-soft" style={{ padding: '14px 18px' }}>
                <div style={{ fontWeight: 700, color: 'var(--royal-blue)', marginBottom: 4 }}>
                  {solver.verdictTitleTh}
                </div>
                <div style={{ fontSize: '0.93rem', color: 'var(--text-secondary)' }}>
                  {solver.verdictDetailTh}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-emerald btn-lg"
              style={{ width: '100%' }}
              onClick={() => onApplyToSimulator(solver.recommendedExtraPct)}
            >
              <span>นำตัวเลขนี้ไปจำลองอนาคต</span>
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
