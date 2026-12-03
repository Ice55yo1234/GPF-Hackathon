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
  savingToDb: boolean;
  onSaveToAccount: () => void;
  onCopyCheatSheet: (summaryText: string) => void;
}

export const CheatSheetTab: React.FC<CheatSheetTabProps> = ({
  userDisplayName,
  input,
  result,
  selectedPlanId,
  savingToDb,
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
      `สำหรับ: ${userDisplayName || 'ผู้วางแผนการเงินข้าราชการ'} (อายุ ${input.currentAge} ปี → เกษียณ 60 ปี)`,
      '----------------------------------------------------',
      `ขั้นตอนที่ 1: เปิดแอป My GPF → เมนู "เปลี่ยนแปลงอัตราเงินออมเพิ่ม" → ตั้งค่าออมเพิ่มเป็น ${input.extraSavingsPct}% (รวมสะสมพื้นฐาน 3% เป็น ${totalMemberPct}% ของเงินเดือน)`,
      `ขั้นตอนที่ 2: เมนู "เปลี่ยนแผนการลงทุน" → เลือก "${plan.nameTh}"`,
      'ขั้นตอนที่ 3: ตั้งแจ้งเตือนในปฏิทินทุกเดือน เมษายน และ ตุลาคม (รอบเลื่อนเงินเดือน) เพื่อทบทวนปรับออมเพิ่มอีก 1%–2%',
      '----------------------------------------------------',
      `• เงินใช้รายเดือนหลังเกษียณคาดการณ์ (ค่าเงินวันนี้): ${formatTHB(result.totalProjectedMonthlyTodayValue)} บาท/เดือน`,
      `• เงินก้อน กบข. คาดการณ์ ณ อายุ 60 ปี: ${formatCompactTHB(result.totalProjectedFund)}`,
      `• ต้นทุนออมเพิ่มสุทธิหลังหักลดหย่อนภาษี: วันละ ${formatTHB(dailyNetCost)} บาท (${formatTHB(extraNetMonthly)} บาท/เดือน)`,
    ].join('\n');

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 26 }}>
      {/* Action Header */}
      <div className="screen-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="screen-title">ใบสรุปตั้งค่าแอป My GPF ส่วนตัว</h1>
          <p className="screen-subtitle">
            ทำตาม 3 ขั้นตอนนี้บนสมาร์ตโฟนของคุณ เพื่อเปลี่ยนแผนจำลองให้เป็นเงินเกษียณจริง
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
            <span>พิมพ์ใบสรุป</span>
          </button>
          <button
            type="button"
            disabled={savingToDb}
            className="btn btn-emerald"
            onClick={onSaveToAccount}
          >
            <BookmarkCheck size={18} />
            <span>
              {savingToDb
                ? 'กำลังบันทึก...'
                : userDisplayName
                ? 'บันทึกแผนของฉันลงบัญชี'
                : 'สมัครสมาชิกเพื่อบันทึกแผน'}
            </span>
          </button>
        </div>
      </div>

      {/* Printable Cheat Sheet Card */}
      <div className="surface-card" style={{ padding: 36, display: 'flex', flexDirection: 'column', gap: 26 }}>
        {/* Summary Banner */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 18,
            padding: 24,
            borderRadius: 18,
            background: 'var(--navy)',
            color: 'var(--white)',
          }}
        >
          <div>
            <div style={{ fontSize: 14, color: 'rgba(234, 240, 246, 0.8)' }}>
              เงินใช้รายเดือนเมื่อเกษียณ (ค่าเงินวันนี้)
            </div>
            <div className="tabular-nums" style={{ fontSize: 32, fontWeight: 700, marginTop: 4 }}>
              {formatTHB(result.totalProjectedMonthlyTodayValue)} บ.
            </div>
          </div>

          <div>
            <div style={{ fontSize: 14, color: 'rgba(234, 240, 246, 0.8)' }}>
              เงินก้อน กบข. คาดการณ์ ณ อายุ 60 ปี
            </div>
            <div className="tabular-nums" style={{ fontSize: 32, fontWeight: 700, marginTop: 4, color: '#A7F3D0' }}>
              {formatCompactTHB(result.totalProjectedFund)}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 14, color: 'rgba(234, 240, 246, 0.8)' }}>
              ต้นทุนออมเพิ่มสุทธิหลังลดหย่อนภาษี
            </div>
            <div className="tabular-nums" style={{ fontSize: 32, fontWeight: 700, marginTop: 4, color: 'var(--soft-gold)' }}>
              วันละ {formatTHB(dailyNetCost)} บ.
            </div>
          </div>
        </div>

        {/* 3 Actionable Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="cheatsheet-step">
            <div className="cheatsheet-num">1</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18, fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                <Smartphone size={19} color="#527DA5" />
                <span>เปิดแอป My GPF → เมนู “เปลี่ยนแปลงอัตราเงินออมเพิ่ม”</span>
              </div>
              <p style={{ margin: 0, fontSize: 16.5, color: 'var(--text-primary)' }}>
                ตั้งค่าอัตราเงินออมเพิ่มเป็น{' '}
                <strong
                  className="tabular-nums"
                  style={{
                    fontSize: 20,
                    color: 'var(--emerald-dark)',
                    background: 'var(--emerald-bg)',
                    padding: '2px 10px',
                    borderRadius: 8,
                  }}
                >
                  {input.extraSavingsPct}%
                </strong>{' '}
                (เมื่อรวมกับเงินสะสมตามกฎหมาย 3% จะเป็นสะสมรวม <strong>{totalMemberPct}%</strong> ของเงินเดือน)
              </p>
            </div>
          </div>

          <div className="cheatsheet-step">
            <div className="cheatsheet-num">2</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18, fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                <Sliders size={19} color="#527DA5" />
                <span>เมนู “เปลี่ยนแผนการลงทุน”</span>
              </div>
              <p style={{ margin: 0, fontSize: 16.5, color: 'var(--text-primary)' }}>
                เลือกแผนการลงทุน{' '}
                <strong
                  style={{
                    fontSize: 19,
                    color: 'var(--navy)',
                    background: 'var(--ice-gray)',
                    padding: '2px 12px',
                    borderRadius: 8,
                  }}
                >
                  {plan.nameTh}
                </strong>{' '}
                — {plan.suitableForTh}
              </p>
            </div>
          </div>

          <div className="cheatsheet-step">
            <div className="cheatsheet-num">3</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18, fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                <BellRing size={19} color="#C6A66B" />
                <span>ตั้งแจ้งเตือนออมเพิ่มอัตโนมัติในรอบปรับเงินเดือน (เมษายน / ตุลาคม)</span>
              </div>
              <p style={{ margin: 0, fontSize: 16.5, color: 'var(--text-primary)' }}>
                ทุกครั้งที่ได้รับการเลื่อนเงินเดือนในเดือน<strong>เมษายน</strong>และ<strong>ตุลาคม</strong> แนะนำขยับอัตราออมเพิ่มอีกปีละ{' '}
                <strong>1%–2%</strong> เพื่อให้เงินเกษียณโตก้าวกระโดดโดยที่เงินรับสุทธิในมือไม่ลดลงจากเดิม
              </p>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 13.5, color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: 14 }}>
          หมายเหตุ: ใบสรุปนี้คำนวณเพื่อช่วยวางแผนการเงินส่วนบุคคลสำหรับสมาชิก กบข. (ทีมหมวกฟาง • GPF024A) ผลตอบแทนในอนาคตเป็นการประมาณการตามสมมติฐานและไม่ได้เชื่อมต่อคำสั่งทำรายการจริงในแอป My GPF
        </div>
      </div>
    </div>
  );
};
