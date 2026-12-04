import React from 'react';
import type {
  InstitutionalTopicId,
  InvestmentPlanId,
  WorkspaceSection,
} from '../types/lifeshift';

interface MegaFooterProps {
  onNavigateSection: (section: WorkspaceSection, anchorId?: string) => void;
  onSelectPlanAndView: (planId: InvestmentPlanId) => void;
  onOpenTopicModal: (topic: InstitutionalTopicId) => void;
  onOpenPdpaModal: () => void;
  onExportJsonAction: () => void;
}

export const MegaFooter: React.FC<MegaFooterProps> = ({
  onNavigateSection,
  onSelectPlanAndView,
  onOpenTopicModal,
  onOpenPdpaModal,
  onExportJsonAction,
}) => {
  return (
    <footer className="mega-footer">
      <div className="container">
        <div className="mega-footer-grid">
          {/* Column 1: เกี่ยวกับ LIFE//SHIFT */}
          <div>
            <h4 className="mega-col-title">เกี่ยวกับ LIFE//SHIFT</h4>
            <ul className="mega-link-list">
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onOpenTopicModal('about_lifeshift')}
                >
                  วัตถุประสงค์ระบบและความมุ่งหมาย
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onOpenTopicModal('mygpf_workflow')}
                >
                  โครงสร้างการทำงานร่วมกับแอป My GPF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onOpenTopicModal('team_gpf024a')}
                >
                  ทีมผู้พัฒนา GPF024A หมวกฟาง
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: เครื่องมือวางแผนสมาชิก */}
          <div>
            <h4 className="mega-col-title">เครื่องมือวางแผนสมาชิก</h4>
            <ul className="mega-link-list">
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onNavigateSection('planning', 'section-debt-compare')}
                >
                  วิเคราะห์เงินเดือนและหนี้สหกรณ์
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onNavigateSection('future', 'section-pension-sim')}
                >
                  คำนวณบำนาญกรมบัญชีกลาง + กบข.
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onNavigateSection('planning', 'section-tax-pnd91')}
                >
                  คำนวณลดหย่อนภาษี ภ.ง.ด.91
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onNavigateSection('report', 'section-executive-report')}
                >
                  โพยตั้งค่า My GPF และรายงานสรุปแผน
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: การลงทุนอย่างรับผิดชอบ */}
          <div>
            <h4 className="mega-col-title">การลงทุนอย่างรับผิดชอบ</h4>
            <ul className="mega-link-list">
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onSelectPlanAndView('lifepath')}
                >
                  แผนสมดุลตามอายุ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onSelectPlanAndView('equity')}
                >
                  แผนหุ้นทุนเพื่อการเติบโตยั่งยืน
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onNavigateSection('invest', 'section-esg-vision')}
                >
                  กรอบความยั่งยืนและเศรษฐกิจไทยยั่งยืน
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: ความมั่นคงปลอดภัยและ PDPA */}
          <div>
            <h4 className="mega-col-title">ความมั่นคงปลอดภัยและ PDPA</h4>
            <ul className="mega-link-list">
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={onOpenPdpaModal}
                >
                  นโยบายคุ้มครองข้อมูลส่วนบุคคล
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={onExportJsonAction}
                >
                  ส่งออกข้อมูลส่วนบุคคล JSON
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={onOpenPdpaModal}
                >
                  สิทธิในการลบข้อมูลถาวร
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onOpenTopicModal('security_sha256')}
                >
                  มาตรฐานเข้ารหัส SHA-256 และ AES-256
                </button>
              </li>
            </ul>
          </div>

          {/* Column 5: เชื่อมต่อบริการ กบข. */}
          <div>
            <h4 className="mega-col-title">เชื่อมต่อบริการ กบข.</h4>
            <ul className="mega-link-list">
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onOpenTopicModal('gpf_contact_1179')}
                >
                  ศูนย์บริการข้อมูลสมาชิก กบข. โทร. 1179
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onNavigateSection('report', 'section-executive-report')}
                >
                  คู่มือใช้งานร่วมกับแอป My GPF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="mega-link-btn"
                  onClick={() => onOpenTopicModal('salary_raise_calendar')}
                >
                  ปฏิทินรอบปรับเงินเดือน เม.ย. / ต.ค.
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mega-footer-bottom">
          <div>
            <strong style={{ color: '#FFFFFF' }}>LIFE//SHIFT</strong> — ระบบวางแผนการเงินเพื่อการเกษียณสำหรับข้าราชการไทย พัฒนาโดยทีมหมวกฟาง (รหัสทีม GPF024A)
          </div>
          <div>
            ประมวลผลตามหลักเกณฑ์ภาษีเงินได้บุคคลธรรมดา (ภ.ง.ด.91) และสูตรบำนาญข้าราชการกรมบัญชีกลาง • ไม่เก็บเลขประจำตัวประชาชนและรหัสผ่านแอป My GPF
          </div>
        </div>
      </div>
    </footer>
  );
};
