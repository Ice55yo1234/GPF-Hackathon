import React from 'react';
import {
  BookmarkCheck,
  Copy,
  Printer,
  Smartphone,
  Sliders,
  BellRing,
} from 'lucide-react';
import { getPlanById } from '../data/gpfConstants';
import {
  estimateGpfTaxImpact,
  formatCompactTHB,
  formatTHB,
} from '../utils/gpfCalculator';
import type {
  FinancialInput,
  InvestmentPlanId,
  SimulationResult,
} from '../types/lifeshift';

interface CheatSheetTabProps {
  userDisplayName: string | null;
  input: FinancialInput;
  result: SimulationResult;
  selectedPlanId: InvestmentPlanId;
  savingPlan: boolean;
  onSaveToAccount: () => void;
  onCopyCheatSheet: (summaryText: string) => void;
}

export const CheatSheetTab: React.FC<CheatSheetTabProps> = ({
  userDisplayName,
  input,
  result,
  selectedPlanId,
  savingPlan,
  onSaveToAccount,
  onCopyCheatSheet,
}) => {
  const plan = getPlanById(selectedPlanId);
  const totalMemberPct = 3 + input.extraSavingsPct;

  const baseTax = estimateGpfTaxImpact(input.currentSalary, 0.03, 0);
  const currentTax = estimateGpfTaxImpact(
    input.currentSalary,
    0.03,
    input.extraSavingsPct
  );
  const extraGrossMonthly = Math.round(
    (input.currentSalary * input.extraSavingsPct) / 100
  );
  const extraNetMonthly = Math.max(
    0,
    extraGrossMonthly -
      Math.max(0, currentTax.estimatedMonthlyTaxSaved - baseTax.estimatedMonthlyTaxSaved)
  );
  const dailyNetCost = Math.round(extraNetMonthly / 30);

  const buildSummaryText = () =>
    [
      'LIFE//SHIFT — ใบสรุปตั้งค่าแอป My GPF ส่วนตัว',
      `เจ้าของแผน: ${userDisplayName ? `คุณ ${userDisplayName}` : 'สมาชิก กบข.'} (อายุ ${input.currentAge} ปี → เกษียณ 60 ปี)`,
      '----------------------------------------------------',
      `ขั้นตอนที่ 1: เปิดแอป My GPF → เมนู "เปลี่ยนแปลงอัตราเงินออมเพิ่ม" → ปรับอัตราออมเพิ่มเป็น ${input.extraSavingsPct}% (รวมสะสมตามกฎหมาย 3% เป็น ${totalMemberPct}% ของเงินเดือน)`,
      `ขั้นตอนที่ 2: เมนู "เปลี่ยนแผนการลงทุน" → เลือก "${plan.nameTh}"`,
      'ขั้นตอนที่ 3: ตั้งแจ้งเตือนในปฏิทินทุกเดือน เมษายน และ ตุลาคม (รอบเลื่อนเงินเดือน) เพื่อปรับออมเพิ่มอีกปีละ 1%–2%',
      '----------------------------------------------------',
      `• เงินใช้รายเดือนหลังเกษียณในมูลค่าปัจจุบัน: ${formatTHB(result.totalProjectedMonthlyTodayValue)} บาท/เดือน`,
      `• เงินก้อน กบข. คาดการณ์ ณ อายุ 60 ปี: ${formatCompactTHB(result.totalProjectedFund)}`,
      `• ต้นทุนออมเพิ่มสุทธิหลังหักลดหย่อนภาษี: วันละ ${formatTHB(dailyNetCost)} บาท (${formatTHB(extraNetMonthly)} บาท/เดือน)`,
    ].join('\n');

  return (
    <div style={{ maxWidth: 980, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="screen-header" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="screen-title">โพยตั้งค่า My GPF ส่วนตัว</h2>
          <p className="screen-subtitle">
            ทำตามคู่มือ 3 ขั้นตอนนี้บนแอปพลิเคชัน My GPF จริงของคุณ เพื่อเริ่มสร้างความมั่นคงหลังเกษียณตามแผนที่วางไว้
          </p>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onCopyCheatSheet(buildSummaryText())}
          >
            <Copy size={17} />
            <span>คัดลอกโพย</span>
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => window.print()}
          >
            <Printer size={17} />
            <span>พิมพ์ใบสรุป 1 หน้า</span>
          </button>
          <button
            type="button"
            disabled={savingPlan}
            className="btn btn-emerald"
            onClick={onSaveToAccount}
          >
            <BookmarkCheck size={18} />
            <span>
              {savingPlan
                ? 'กำลังเข้ารหัสและบันทึก...'
                : userDisplayName
                ? 'บันทึกแผนลงบัญชีของฉัน'
                : 'สมัครสมาชิกเพื่อบันทึกแผนนี้'}
            </span>
          </button>
        </div>
      </div>

      {/* Printable 1-Page Executive Sheet */}
      <div className="surface-card" style={{ padding: 34, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 14,
            borderBottom: '2px solid var(--royal-blue)',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--royal-blue)' }}>
              LIFE//SHIFT • คู่มือตั้งค่าส่วนบุคคลสำหรับสมาชิก กบข.
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 700, color: 'var(--charcoal)' }}>
              {userDisplayName ? `แผนการเงินของคุณ ${userDisplayName}` : 'ใบสรุปแผนการออมและการลงทุนส่วนบุคคล'}
            </div>
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            อายุปัจจุบัน {input.currentAge} ปี • ระยะเวลาสะสมถึงเกษียณ {result.yearsToRetire} ปี
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 16,
            padding: 22,
            borderRadius: 16,
            background: 'linear-gradient(135deg, var(--royal-blue-dark) 0%, var(--royal-blue) 100%)',
            borderBottom: '4px solid var(--amber-gold)',
            color: 'var(--white)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.86rem', color: 'rgba(255, 255, 255, 0.85)' }}>
              เงินใช้รายเดือนหลังเกษียณ (มูลค่าปัจจุบัน)
            </div>
            <div className="tabular-nums" style={{ fontSize: '1.85rem', fontWeight: 700, marginTop: 4 }}>
              {formatTHB(result.totalProjectedMonthlyTodayValue)} บ./ด.
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.86rem', color: 'rgba(255, 255, 255, 0.85)' }}>
              เงินก้อน กบข. คาดการณ์ ณ อายุ 60 ปี
            </div>
            <div className="tabular-nums" style={{ fontSize: '1.85rem', fontWeight: 700, marginTop: 4, color: '#A7F3D0' }}>
              {formatCompactTHB(result.totalProjectedFund)}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.86rem', color: 'rgba(255, 255, 255, 0.85)' }}>
              ต้นทุนออมเพิ่มสุทธิหลังหักภาษี
            </div>
            <div className="tabular-nums" style={{ fontSize: '1.85rem', fontWeight: 700, marginTop: 4, color: '#FFE08A' }}>
              วันละ {formatTHB(dailyNetCost)} บ.
            </div>
          </div>
        </div>

        {/* 3 Step-by-Step Instructions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="cheatsheet-step">
            <div className="cheatsheet-num">1</div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '1.08rem',
                  fontWeight: 700,
                  color: 'var(--royal-blue)',
                  marginBottom: 4,
                }}
              >
                <Smartphone size={19} />
                <span>เปิดแอป My GPF → เมนู “เปลี่ยนแปลงอัตราเงินออมเพิ่ม”</span>
              </div>
              <p style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                ตั้งค่าอัตราเงินออมเพิ่มเป็น{' '}
                <strong
                  className="tabular-nums"
                  style={{
                    fontSize: '1.15rem',
                    color: 'var(--emerald-dark)',
                    background: 'var(--emerald-bg)',
                    padding: '2px 10px',
                    borderRadius: 8,
                  }}
                >
                  {input.extraSavingsPct}%
                </strong>{' '}
                (รวมกับเงินสะสมตามกฎหมาย 3% เป็นสะสมรวม <strong>{totalMemberPct}%</strong> ของเงินเดือน)
              </p>
            </div>
          </div>

          <div className="cheatsheet-step">
            <div className="cheatsheet-num">2</div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '1.08rem',
                  fontWeight: 700,
                  color: 'var(--royal-blue)',
                  marginBottom: 4,
                }}
              >
                <Sliders size={19} />
                <span>เข้าเมนู “เปลี่ยนแผนการลงทุน”</span>
              </div>
              <p style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                เลือกแผนการลงทุน{' '}
                <strong
                  style={{
                    fontSize: '1.1rem',
                    color: 'var(--royal-blue)',
                    background: 'var(--white)',
                    border: '1px solid var(--border-strong)',
                    padding: '2px 12px',
                    borderRadius: 8,
                  }}
                >
                  {plan.nameTh}
                </strong>{' '}
                ({plan.suitableForTh})
              </p>
            </div>
          </div>

          <div className="cheatsheet-step">
            <div className="cheatsheet-num">3</div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '1.08rem',
                  fontWeight: 700,
                  color: 'var(--royal-blue)',
                  marginBottom: 4,
                }}
              >
                <BellRing size={19} color="#D49200" />
                <span>ตั้งแจ้งเตือนปรับอัตราออมเพิ่มทุกเดือน เมษายน และ ตุลาคม</span>
              </div>
              <p style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                ในรอบปรับเลื่อนเงินเดือนข้าราชการ แนะนำแบ่งส่วนที่เงินเดือนปรับขึ้นไปขยับอัตราออมเพิ่มอีกปีละ{' '}
                <strong>1%–2%</strong> เพื่อเร่งเงินสะสมทบต้นโดยไม่ลดเงินใช้จ่ายสุทธิในชีวิตประจำวัน
              </p>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          หมายเหตุความโปร่งใส: เอกสารนี้ประมวลผลจากข้อมูลที่คุณกำหนดเพื่อใช้ประกอบการตัดสินใจวางแผนการเงินส่วนบุคคล ระบบไม่เชื่อมต่อทำธุรกรรมแทนสมาชิกในแอปพลิเคชัน My GPF
        </div>
      </div>
    </div>
  );
};
