import React, { useMemo } from 'react';
import { ArrowRight, ShieldCheck, Scale } from 'lucide-react';
import {
  formatTHB,
  solveCashflowAndDebtComparison,
} from '../utils/gpfCalculator';

interface CashflowTabProps {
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
}

export const CashflowTab: React.FC<CashflowTabProps> = ({
  age,
  salary,
  monthlyExpense,
  coopDebtRate,
  currentGpfBalance,
  planAnnualReturnRate,
  onUpdateFields,
  onApplyToSimulator,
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
          <h1 className="screen-title">เช็กความไหวของกระเป๋าเงินวันนี้</h1>
          <p className="screen-subtitle">
            คำนวณเพดานออมเพิ่ม กบข. ที่ไม่ทำให้ชีวิตประจำวันตึงมือ พร้อมเทียบความคุ้มค่าระหว่างการโปะหนี้สหกรณ์กับการออมเพิ่ม
          </p>
        </div>
      </div>

      <div className="solver-grid">
        {/* Left Panel: Simple Practical Inputs */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: '0 0 22px', fontSize: 20, color: 'var(--navy)' }}>
              ข้อมูลรายรับและภาระปัจจุบันของคุณ
            </h2>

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
                max={200000}
                step={500}
                value={salary}
                onChange={(e) => onUpdateFields({ salary: Math.max(0, Number(e.target.value) || 0) })}
              />
              <input
                type="range"
                className="clean-slider"
                min={15000}
                max={100000}
                step={500}
                value={Math.min(100000, salary)}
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
                max={200000}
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
            <div className="input-block" style={{ marginBottom: 26 }}>
              <div className="input-label-row">
                <label className="input-label" htmlFor="cf-coop">ดอกเบี้ยหนี้สหกรณ์ต่อปี</label>
                <span className="input-value-pill tabular-nums">{coopDebtRate.toFixed(1)}%</span>
              </div>
              <input
                id="cf-coop"
                type="range"
                className="clean-slider"
                min={0}
                max={10}
                step={0.1}
                value={coopDebtRate}
                onChange={(e) => onUpdateFields({ coopDebtRate: Number(e.target.value) })}
              />
              <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 6 }}>
                เลื่อนเป็น 0% หากปัจจุบันไม่มีหนี้สหกรณ์ออมทรัพย์
              </div>
            </div>
          </div>

          {/* Compact Starting Age & Balance Row */}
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
              <label htmlFor="cf-age" style={{ display: 'block', fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                อายุปัจจุบัน (ปี)
              </label>
              <input
                id="cf-age"
                type="number"
                className="text-input tabular-nums"
                style={{ padding: '9px 12px', fontSize: 16 }}
                min={20}
                max={59}
                value={age}
                onChange={(e) =>
                  onUpdateFields({ age: Math.max(20, Math.min(59, Number(e.target.value) || 33)) })
                }
              />
            </div>
            <div>
              <label htmlFor="cf-bal" style={{ display: 'block', fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                ยอดสะสม กบข. ปัจจุบัน (บาท)
              </label>
              <input
                id="cf-bal"
                type="number"
                className="text-input tabular-nums"
                style={{ padding: '9px 12px', fontSize: 16 }}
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
          {/* Answer Card 1: Safe-to-Save Ceiling */}
          <div className="surface-card-navy">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 15, fontWeight: 600, color: '#A7F3D0' }}>
                <ShieldCheck size={18} color="#10B981" />
                เพดานออมเพิ่มที่ปลอดภัยสำหรับคุณ
              </span>
              <span
                style={{
                  padding: '4px 12px',
                  borderRadius: 999,
                  background: 'rgba(16, 185, 129, 0.2)',
                  color: '#A7F3D0',
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
              >
                ฐานภาษี {solver.marginalTaxRatePct}%
              </span>
            </div>

            {solver.recommendedExtraPct > 0 ? (
              <>
                <div className="hero-number tabular-nums" style={{ color: '#FFFFFF', marginBottom: 10 }}>
                  ออมเพิ่ม {solver.recommendedExtraPct}% จ่ายจริงวันละ {formatTHB(solver.dailyNetCostTHB)} บาท
                </div>
                <p style={{ margin: 0, fontSize: 16.5, color: 'rgba(234, 240, 246, 0.92)' }}>
                  ไม่กระทบเงินใช้จ่ายรายเดือน คิดเป็นเงินออกจากกระเป๋าสุทธิหลังหักลดหย่อนภาษีเพียงเดือนละ{' '}
                  <strong className="tabular-nums">{formatTHB(solver.extraNetMonthlyCostTHB)} บาท</strong>{' '}
                  และยังเหลือเงินสดสำรองคล่องตัวอีกเดือนละ{' '}
                  <strong className="tabular-nums">{formatTHB(solver.remainingSafetyBufferTHB)} บาท</strong>
                </p>
              </>
            ) : (
              <>
                <div className="hero-number tabular-nums" style={{ color: '#FDE68A', marginBottom: 10, fontSize: 34 }}>
                  คงสะสมพื้นฐาน 3% ไว้ก่อนในช่วงนี้
                </div>
                <p style={{ margin: 0, fontSize: 16, color: 'rgba(234, 240, 246, 0.9)' }}>
                  ภาระรายเดือนใกล้เคียงกับรายรับสุทธิ แนะนำรักษาสภาพคล่องและรับเงินสมทบภาครัฐจาก 3% พื้นฐานไปก่อน แล้วค่อยเริ่มออมเพิ่มเมื่อเงินเดือนปรับขึ้น
                </p>
              </>
            )}
          </div>

          {/* Answer Card 2: Coop Debt vs GPF Extra Savings 2-Bar Comparison */}
          <div className="surface-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Scale size={20} color="#193653" />
                <h2 style={{ margin: 0, fontSize: 19, color: 'var(--navy)' }}>
                  เปรียบเทียบความคุ้มค่า: โปะหนี้สหกรณ์ หรือ ออมเพิ่ม กบข.
                </h2>
              </div>

              {/* Bar 1: Coop Loan */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 15.5 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                    นำเงินไปโปะหนี้สหกรณ์ (ประหยัดดอกเบี้ยแน่นอน)
                  </span>
                  <strong className="tabular-nums" style={{ color: 'var(--navy)' }}>
                    {solver.coopAnnualRatePct.toFixed(1)}% ต่อปี
                  </strong>
                </div>
                <div className="compare-bar-track">
                  <div
                    className="compare-bar-fill"
                    style={{
                      width: `${Math.max(4, coopBarWidth)}%`,
                      background: solver.winner === 'coop' ? 'var(--navy)' : 'var(--muted-blue)',
                    }}
                  />
                </div>
              </div>

              {/* Bar 2: GPF Extra */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 15.5 }}>
                  <span style={{ fontWeight: 600, color: 'var(--navy)' }}>
                    ออมเพิ่ม กบข. (รวมเครดิตลดหย่อนภาษี + ผลตอบแทนทบต้น)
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
                <div style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                  {solver.verdictTitleTh}
                </div>
                <div style={{ fontSize: 15, color: 'var(--text-secondary)' }}>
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
