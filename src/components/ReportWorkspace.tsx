import React from 'react';
import {
  BookmarkCheck,
  Copy,
  Printer,
  Smartphone,
  Sliders,
  BellRing,
  ShieldCheck,
} from 'lucide-react';
import { getPlanById } from '../data/gpfConstants';
import { formatCompactTHB, formatTHB } from '../utils/gpfCalculator';
import type {
  PersonalPlanData,
  SimulationResult,
} from '../types/lifeshift';

interface ReportWorkspaceProps {
  memberDisplayName: string | null;
  plan: PersonalPlanData;
  result: SimulationResult;
  savingPlan: boolean;
  onSaveToAccount: () => void;
  onCopySummary: (text: string) => void;
  onOpenPdpaModal: () => void;
}

export const ReportWorkspace: React.FC<ReportWorkspaceProps> = ({
  memberDisplayName,
  plan,
  result,
  savingPlan,
  onSaveToAccount,
  onCopySummary,
  onOpenPdpaModal,
}) => {
  const chosenPlan = getPlanById(plan.selectedPlan);
  const totalMemberPct = 3 + plan.extraSavingPct;
  const displayName = memberDisplayName || plan.fullName.trim() || 'สมาชิกกองทุนบำเหน็จบำนาญข้าราชการ';

  const buildPlainTextSummary = () =>
    [
      '====================================================================',
      'LIFE//SHIFT — รายงานสรุปแผนความมั่นคงทางการเงินและตั้งค่า My GPF ส่วนตัว',
      '====================================================================',
      `ชื่อสมาชิก: ${displayName}`,
      `อายุปัจจุบัน: ${plan.age} ปี | อายุราชการปัจจุบัน: ${plan.yearsOfService} ปี (รวม ณ อายุ 60 ปี: ${result.projectedServiceYears} ปี)`,
      `อัตราเงินเดือนปัจจุบัน: ${formatTHB(plan.salary)} บาท/เดือน | ยอดเงินสะสม กบข. ปัจจุบัน: ${formatTHB(plan.currentGpfBalance)} บาท`,
      '--------------------------------------------------------------------',
      '1. สรุปรายได้หลังเกษียณ ณ อายุ 60 ปี (ในมูลค่าอำนาจซื้อปัจจุบัน)',
      `   • เงินบำนาญรายเดือน (กรมบัญชีกลาง): ${
        plan.includeGovPensionEstimate
          ? `${formatTHB(result.estimatedGovPensionTodayValue)} บาท/เดือน (${result.pensionRatioPct}% ของฐานเฉลี่ย 60 ด.)`
          : 'ไม่ได้เปิดรวมในแผน'
      }`,
      `   • เงินรายเดือนจากกองทุน กบข.: ${formatTHB(result.monthlyDrawdownTodayValue)} บาท/เดือน (จากเงินก้อนคาดการณ์ ${formatCompactTHB(result.totalProjectedFund)})`,
      `   • รายได้รวมต่อเดือนเมื่อเกษียณ: ${formatTHB(result.totalProjectedMonthlyTodayValue)} บาท/เดือน (เป้าหมาย: ${formatTHB(plan.targetRetirementIncome)} บาท/เดือน)`,
      '',
      '2. สิทธิประโยชน์ลดหย่อนภาษีเงินได้บุคคลธรรมดา (ภ.ง.ด.91)',
      `   • ภาษีที่ประหยัดได้จริงจากการออมเพิ่ม (+${plan.extraSavingPct}%): ${formatTHB(result.taxImpact.extraAnnualTaxSaved)} บาท/ปี`,
      `   • ต้นทุนออมเพิ่มสุทธิหลังลดหย่อนภาษี: วันละ ${formatTHB(result.taxImpact.dailyExtraNetCost)} บาท (${formatTHB(result.taxImpact.monthlyExtraNetCost)} บาท/เดือน)`,
      '',
      '3. ขั้นตอนตั้งค่าในแอปพลิเคชัน My GPF',
      `   [ขั้นตอนที่ 1] เปิดแอป My GPF → เมนู "เปลี่ยนแปลงอัตราเงินออมเพิ่ม" → ปรับอัตราออมเพิ่มเป็น ${plan.extraSavingPct}% (รวมสะสมตามกฎหมาย 3% เป็น ${totalMemberPct}%)`,
      `   [ขั้นตอนที่ 2] เข้าเมนู "เปลี่ยนแผนการลงทุน" → เลือก "${chosenPlan.nameTh}"`,
      '   [ขั้นตอนที่ 3] ตั้งแจ้งเตือนทบทวนอัตราออมเพิ่มทุกวันที่ 1 เมษายน และ 1 ตุลาคม (รอบเลื่อนเงินเดือน)',
      '====================================================================',
    ].join('\n');

  return (
    <div className="main-workspace">
      <div className="container">
        <section id="section-executive-report" style={{ maxWidth: 1020, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="section-heading-bar no-print" style={{ marginBottom: 0 }}>
            <div>
              <h1 className="screen-title">
                โพยตั้งค่า My GPF และรายงานสรุปแผนส่วนบุคคล
              </h1>
              <p className="screen-subtitle">
                เอกสารสรุปทางการสำหรับนำไปตั้งค่าจริงในแอปพลิเคชัน My GPF และพิมพ์เก็บไว้ทบทวนร่วมกับครอบครัว
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onCopySummary(buildPlainTextSummary())}
              >
                <Copy size={16} />
                <span>คัดลอกสรุปแผน</span>
              </button>

              <button
                type="button"
                className="btn btn-royal"
                onClick={() => window.print()}
              >
                <Printer size={16} />
                <span>พิมพ์รายงาน / บันทึกเป็น PDF</span>
              </button>

              <button
                type="button"
                disabled={savingPlan}
                className="btn btn-emerald"
                onClick={onSaveToAccount}
              >
                <BookmarkCheck size={17} />
                <span>
                  {savingPlan
                    ? 'กำลังบันทึก...'
                    : memberDisplayName
                    ? 'บันทึกแผนลงบัญชีสมาชิก'
                    : 'ลงทะเบียนบันทึกแผน'}
                </span>
              </button>
            </div>
          </div>

          {/* Official Executive Printable Sheet */}
          <div className="surface-card" style={{ padding: 34, display: 'flex', flexDirection: 'column', gap: 22 }}>
            {/* Official Document Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                paddingBottom: 16,
                borderBottom: '3px solid var(--royal-blue)',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--royal-blue)', letterSpacing: 0.4 }}>
                  LIFE//SHIFT • เอกสารวางแผนความมั่นคงทางการเงินสมาชิก กบข.
                </div>
                <h2 style={{ margin: '4px 0 0', fontSize: '1.45rem', color: 'var(--charcoal)' }}>
                  รายงานสรุปแผนความมั่นคงทางการเงินและตั้งค่า My GPF ส่วนตัว
                </h2>
              </div>
              <div style={{ textAlign: 'right', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div>วันที่ออกรายงาน: {new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                <div>รหัสระบบ: GPF024A • ทีมหมวกฟาง</div>
              </div>
            </div>

            {/* Block 1: Member Profile Summary Table */}
            <div>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.05rem', color: 'var(--royal-blue)' }}>
                ส่วนที่ 1: ข้อมูลทะเบียนวางแผนของสมาชิก
              </h3>
              <table className="inst-table">
                <tbody>
                  <tr>
                    <td style={{ width: '25%', color: 'var(--text-secondary)' }}>ชื่อ-นามสกุลสมาชิก</td>
                    <td style={{ width: '25%', fontWeight: 700 }}>{displayName}</td>
                    <td style={{ width: '25%', color: 'var(--text-secondary)' }}>อายุปัจจุบัน / เกษียณ</td>
                    <td className="tabular-nums" style={{ width: '25%', fontWeight: 700 }}>
                      {plan.age} ปี → 60 ปี (เหลือ {result.yearsToRetire} ปี)
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: 'var(--text-secondary)' }}>อายุราชการปัจจุบัน / ณ เกษียณ</td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {plan.yearsOfService} ปี → รวม {result.projectedServiceYears} ปี
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>เงินเดือนปัจจุบัน</td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {formatTHB(plan.salary)} บาท/เดือน
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: 'var(--text-secondary)' }}>ยอดเงินสะสม กบข. ปัจจุบัน</td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {formatTHB(plan.currentGpfBalance)} บาท
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>แผนการลงทุนที่เลือก</td>
                    <td style={{ fontWeight: 700, color: 'var(--royal-blue)' }}>
                      {chosenPlan.nameTh} ({(chosenPlan.annualReturnRate * 100).toFixed(1)}%/ปี)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Block 2: Pension + GPF Monthly Income & PND 91 Tax Summary */}
            <div>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.05rem', color: 'var(--royal-blue)' }}>
                ส่วนที่ 2: สรุปรายได้หลังเกษียณ ณ อายุ 60 ปี และสิทธิลดหย่อนภาษี ภ.ง.ด.91
              </h3>
              <div className="grid-4">
                <div className="surface-card-soft" style={{ padding: 14 }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    บำนาญกรมบัญชีกลาง (มูลค่าปัจจุบัน)
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '1.28rem', fontWeight: 700, color: 'var(--royal-blue)', marginTop: 4 }}>
                    {plan.includeGovPensionEstimate
                      ? `${formatTHB(result.estimatedGovPensionTodayValue)} บ./ด.`
                      : 'ไม่ได้นับรวม'}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    อัตรา {result.pensionRatioPct}% ของฐานเฉลี่ย 60 ด.
                  </div>
                </div>

                <div className="surface-card-soft" style={{ padding: 14 }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    เงินรายเดือนจาก กบข. (มูลค่าปัจจุบัน)
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '1.28rem', fontWeight: 700, color: 'var(--emerald-dark)', marginTop: 4 }}>
                    +{formatTHB(result.monthlyDrawdownTodayValue)} บ./ด.
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    เงินก้อน ณ 60: {formatCompactTHB(result.totalProjectedFund)}
                  </div>
                </div>

                <div
                  className="surface-card-soft"
                  style={{
                    padding: 14,
                    background: 'var(--emerald-bg)',
                    borderColor: 'var(--emerald-border)',
                  }}
                >
                  <div style={{ fontSize: '0.8rem', color: 'var(--charcoal)', fontWeight: 600 }}>
                    รายได้รวมต่อเดือนหลังเกษียณ
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--emerald-dark)', marginTop: 4 }}>
                    {formatTHB(result.totalProjectedMonthlyTodayValue)} บ./ด.
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    เป้าหมาย: {formatTHB(plan.targetRetirementIncome)} บ./ด.
                  </div>
                </div>

                <div
                  className="surface-card-soft"
                  style={{
                    padding: 14,
                    background: 'var(--amber-gold-bg)',
                    borderColor: 'var(--amber-gold-border)',
                  }}
                >
                  <div style={{ fontSize: '0.8rem', color: '#7A5200', fontWeight: 600 }}>
                    ประหยัดภาษีออมเพิ่ม (ภ.ง.ด.91)
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '1.35rem', fontWeight: 700, color: '#8A5D00', marginTop: 4 }}>
                    {formatTHB(result.taxImpact.extraAnnualTaxSaved)} บ./ปี
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    ต้นทุนสุทธิวันละ {formatTHB(result.taxImpact.dailyExtraNetCost)} บาท
                  </div>
                </div>
              </div>
            </div>

            {/* Block 3: 3 Step-by-Step My GPF Configuration Actions */}
            <div>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', color: 'var(--royal-blue)' }}>
                ส่วนที่ 3: ขั้นตอนปฏิบัติการตั้งค่าในแอปพลิเคชัน My GPF (3 ขั้นตอน)
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="cheatsheet-step">
                  <div className="cheatsheet-num">1</div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--royal-blue)', marginBottom: 3 }}>
                      <Smartphone size={18} />
                      <span>เมนู “เปลี่ยนแปลงอัตราเงินออมเพิ่ม” บนแอป My GPF</span>
                    </div>
                    <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                      กำหนดอัตราเงินออมเพิ่มเป็น{' '}
                      <strong className="tabular-nums" style={{ color: 'var(--emerald-dark)' }}>
                        {plan.extraSavingPct}%
                      </strong>{' '}
                      (เมื่อรวมเงินสะสมตามกฎหมาย 3% จะเป็นสะสมรวม <strong>{totalMemberPct}%</strong> ของเงินเดือน คิดเป็นต้นทุนจ่ายสุทธิหลังหักลดหย่อนภาษีเพียงวันละ{' '}
                      <strong className="tabular-nums">{formatTHB(result.taxImpact.dailyExtraNetCost)} บาท</strong>)
                    </div>
                  </div>
                </div>

                <div className="cheatsheet-step">
                  <div className="cheatsheet-num">2</div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--royal-blue)', marginBottom: 3 }}>
                      <Sliders size={18} />
                      <span>เมนู “เปลี่ยนแผนการลงทุน” บนแอป My GPF</span>
                    </div>
                    <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                      เลือกแผนการลงทุน <strong>{chosenPlan.nameTh}</strong> ({chosenPlan.allocationSummaryTh}) เพื่อให้สอดคล้องกับระยะเวลาสะสมอีก {result.yearsToRetire} ปีก่อนเกษียณ
                    </div>
                  </div>
                </div>

                <div className="cheatsheet-step">
                  <div className="cheatsheet-num">3</div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--royal-blue)', marginBottom: 3 }}>
                      <BellRing size={18} color="#D49200" />
                      <span>ทบทวนปรับเพิ่มตามรอบเลื่อนเงินเดือนข้าราชการ (1 เมษายน / 1 ตุลาคม)</span>
                    </div>
                    <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                      ตั้งแจ้งเตือนในปฏิทินทุกวันที่ <strong>1 เมษายน</strong> และ <strong>1 ตุลาคม</strong> เพื่อพิจารณาขยับอัตราออมเพิ่มอีกปีละ 1%–2% จากส่วนเงินเดือนที่ปรับเพิ่มขึ้น
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                paddingTop: 12,
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <span>
                เอกสารนี้จัดทำโดยระบบ LIFE//SHIFT เพื่อประกอบการวางแผนส่วนบุคคลตามหลักเกณฑ์ภาษี ภ.ง.ด.91 และสูตรบำนาญกรมบัญชีกลาง ไม่ใช่เอกสารรับรองสิทธิอย่างเป็นทางการจาก กบข.
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm no-print"
                onClick={onOpenPdpaModal}
              >
                <ShieldCheck size={14} />
                <span>จัดการข้อมูลส่วนบุคคล (PDPA)</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
