import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { HeroShortcutBanner } from './components/HeroShortcutBanner';
import { CashflowTab } from './components/CashflowTab';
import { SimulatorTab } from './components/SimulatorTab';
import { CheatSheetTab } from './components/CheatSheetTab';
import { AuthModal } from './components/AuthModal';
import { PdpaModal } from './components/PdpaModal';
import { ToastContainer } from './components/Toast';
import {
  GPF_RULES_CONFIG,
  INITIAL_PERSONAL_PLAN,
  getPlanById,
} from './data/gpfConstants';
import {
  deleteUserAccountPermanently,
  exportUserPdpaJson,
  logoutCurrentUser,
  persistUserPlan,
  restoreSessionWithPlan,
} from './services/authService';
import {
  simulateRetirement,
  solveCashflowAndDebtComparison,
} from './utils/gpfCalculator';
import type {
  AuthenticatedSession,
  FinancialInput,
  FontScale,
  InvestmentPlanId,
  PersonalPlanData,
  ToastMessage,
  WorkspaceTab,
} from './types/lifeshift';

const VISITOR_DRAFT_KEY = 'lifeshift_visitor_draft_v1';
const FONT_SCALE_STORAGE_KEY = 'lifeshift_font_scale_v1';

function loadInitialFontScale(): FontScale {
  try {
    const saved = window.localStorage.getItem(FONT_SCALE_STORAGE_KEY);
    if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
  } catch {
    // ignore
  }
  return 'md';
}

function loadVisitorDraft(): PersonalPlanData {
  try {
    const raw = window.localStorage.getItem(VISITOR_DRAFT_KEY);
    if (!raw) return INITIAL_PERSONAL_PLAN;
    const parsed = JSON.parse(raw) as Partial<PersonalPlanData>;
    return { ...INITIAL_PERSONAL_PLAN, ...parsed };
  } catch {
    return INITIAL_PERSONAL_PLAN;
  }
}

export const App: React.FC = () => {
  const [fontScale, setFontScale] = useState<FontScale>(loadInitialFontScale);
  const [plan, setPlan] = useState<PersonalPlanData>(loadVisitorDraft);
  const [session, setSession] = useState<AuthenticatedSession | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('cashflow');
  const [crisisStressTest, setCrisisStressTest] = useState(false);
  const [salaryRaiseBoosterOn, setSalaryRaiseBoosterOn] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialView, setAuthInitialView] = useState<'signin' | 'signup'>('signin');
  const [pdpaModalOpen, setPdpaModalOpen] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply font-size accessibility scale (ก เล็ก / ก กลาง / ก ใหญ่) to root HTML element
  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', fontScale);
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, fontScale);
    } catch {
      // ignore
    }
  }, [fontScale]);

  // Restore encrypted user session & personal plan on initial load
  useEffect(() => {
    restoreSessionWithPlan().then((restored) => {
      if (restored) {
        setSession(restored.session);
        setPlan(restored.plan);
      }
    });
  }, []);

  // Keep visitor draft saved until they register, and auto-persist encrypted plan changes for logged-in members
  useEffect(() => {
    if (!session) {
      try {
        window.localStorage.setItem(VISITOR_DRAFT_KEY, JSON.stringify(plan));
      } catch {
        // ignore
      }
    }
  }, [plan, session]);

  const selectedPlanObj = useMemo(
    () => getPlanById(plan.selectedPlan),
    [plan.selectedPlan]
  );

  const estimatedServiceYears = useMemo(
    () => Math.max(1, plan.age - 24),
    [plan.age]
  );

  const baseZeroExtraInput: FinancialInput = useMemo(
    () => ({
      currentAge: plan.age,
      retirementAge: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_AGE,
      currentSalary: plan.salary,
      salaryGrowthRate: GPF_RULES_CONFIG.DEFAULT_SALARY_GROWTH_RATE,
      inflationRate: GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE,
      yearsOfService: estimatedServiceYears,
      currentSavings: plan.currentGpfBalance,
      basicMemberRate: GPF_RULES_CONFIG.BASIC_MEMBER_RATE,
      extraSavingsPct: 0,
      govMatchRate: GPF_RULES_CONFIG.GOV_MATCH_RATE,
      includeCompensation2Pct: plan.includeCompensation2Pct,
      annualReturnRate: 0.032,
      crisisShockFactor: 0.18,
      crisisStressTest: false,
      salaryRaiseAutoSaveRatio: 0,
      retirementYears: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_YEARS,
      postRetirementReturnRate: GPF_RULES_CONFIG.DEFAULT_POST_RETIREMENT_RETURN,
      monthlyGoal: plan.targetRetirementIncome,
      includeGovPensionEstimate: plan.includeGovPensionEstimate,
    }),
    [plan, estimatedServiceYears]
  );

  const currentSimInput: FinancialInput = useMemo(
    () => ({
      ...baseZeroExtraInput,
      extraSavingsPct: plan.extraSavingPct,
      annualReturnRate: selectedPlanObj.annualReturnRate,
      crisisShockFactor: selectedPlanObj.crisisShockFactor,
      crisisStressTest,
      salaryRaiseAutoSaveRatio: salaryRaiseBoosterOn ? 0.25 : 0,
    }),
    [baseZeroExtraInput, plan.extraSavingPct, selectedPlanObj, crisisStressTest, salaryRaiseBoosterOn]
  );

  const currentSimResult = useMemo(
    () => simulateRetirement(currentSimInput),
    [currentSimInput]
  );

  const openAuth = (view: 'signin' | 'signup') => {
    setAuthInitialView(view);
    setAuthModalOpen(true);
  };

  const handleShortcutSelect = (
    target: 'cashflow' | 'simulator' | 'esg_plans' | 'cheatsheet'
  ) => {
    if (target === 'esg_plans') {
      setActiveTab('simulator');
      window.setTimeout(() => {
        document
          .getElementById('esg-plans-section')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return;
    }
    setActiveTab(target);
  };

  const handleApplyCashflowToSimulator = (recommendedExtraPct: number) => {
    const nextPct = recommendedExtraPct > 0 ? recommendedExtraPct : 2;
    setPlan((prev) => ({ ...prev, extraSavingPct: nextPct }));
    setActiveTab('simulator');
    pushToast(
      `นำอัตราออมเพิ่ม ${nextPct}% ไปคำนวณอนาคตแล้ว`,
      'ปรับแผนการลงทุนหรือทดสอบเงินบำนาญต่อได้ทันที'
    );
  };

  const handleSelectPlan = (planId: InvestmentPlanId) => {
    const chosen = getPlanById(planId);
    setPlan((prev) => ({ ...prev, selectedPlan: planId }));
    pushToast(
      `เลือก "${chosen.nameTh}" เรียบร้อยแล้ว`,
      `ผลตอบแทนคาดการณ์ระยะยาว ${(chosen.annualReturnRate * 100).toFixed(1)}% ต่อปี`
    );
  };

  const handleSaveToAccount = async () => {
    if (!session) {
      openAuth('signup');
      return;
    }

    setSavingPlan(true);
    try {
      await persistUserPlan(session.userId, {
        ...plan,
        fullName: session.fullName,
        email: session.email,
      });
      pushToast(
        'บันทึกแผนการเงินเข้ารหัสลงบัญชีสำเร็จ',
        `ออมเพิ่ม ${plan.extraSavingPct}% • ${selectedPlanObj.nameTh}`
      );
    } finally {
      setSavingPlan(false);
    }
  };

  const handleAuthenticated = (
    nextSession: AuthenticatedSession,
    loadedPlan: PersonalPlanData,
    isNewRegistration: boolean
  ) => {
    setSession(nextSession);
    setPlan(loadedPlan);
    pushToast(
      isNewRegistration
        ? `สร้างบัญชีสำเร็จ ยินดีต้อนรับคุณ ${nextSession.fullName}`
        : `เข้าสู่ระบบสำเร็จ ยินดีต้อนรับคุณ ${nextSession.fullName}`,
      isNewRegistration
        ? 'เข้ารหัสและบันทึกแผนการเงินส่วนตัวของคุณเรียบร้อยแล้ว'
        : 'โหลดข้อมูลแผนการเงินที่บันทึกไว้เรียบร้อยแล้ว'
    );
  };

  const handleSignOut = async () => {
    await logoutCurrentUser();
    setSession(null);
    pushToast('ออกจากระบบเรียบร้อยแล้ว', undefined, 'info');
  };

  const handleExportPdpaJson = async () => {
    if (!session) return;
    const bundle = await exportUserPdpaJson(session.userId);
    if (!bundle) {
      pushToast('ไม่พบข้อมูลสำหรับส่งออก', undefined, 'warning');
      return;
    }

    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `lifeshift-pdpa-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    pushToast('ส่งออกข้อมูลส่วนบุคคลสำเร็จ', `ดาวน์โหลดไฟล์ ${filename} เรียบร้อยแล้ว`);
  };

  const handleDeleteAccountPermanently = async () => {
    if (!session) return;
    await deleteUserAccountPermanently(session.userId);
    window.localStorage.removeItem(VISITOR_DRAFT_KEY);
    setSession(null);
    setPlan(INITIAL_PERSONAL_PLAN);
    setActiveTab('cashflow');
    pushToast(
      'ลบบัญชีและข้อมูลส่วนบุคคลทั้งหมดถาวรแล้ว',
      'ข้อมูลของคุณถูกลบออกจากระบบจัดเก็บอย่างสมบูรณ์',
      'info'
    );
  };

  const handleCopyCheatSheet = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast('คัดลอกโพยตั้งค่า My GPF เรียบร้อยแล้ว', 'สามารถนำไปวางในโน้ตหรือแชตส่วนตัวได้ทันที');
    } catch {
      pushToast('ไม่สามารถคัดลอกอัตโนมัติได้', 'กรุณาใช้ปุ่มพิมพ์ใบสรุปแทน', 'warning');
    }
  };

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        fontScale={fontScale}
        session={session}
        onChangeFontScale={setFontScale}
        onSelectTab={(tab) => {
          if (tab === 'simulator' && plan.extraSavingPct === 0) {
            const solver = solveCashflowAndDebtComparison({
              salary: plan.salary,
              monthlyExpense: plan.monthlyExpense,
              coopDebtRatePct: plan.coopDebtRate,
              planAnnualReturnRate: selectedPlanObj.annualReturnRate,
              yearsToRetire: Math.max(1, 60 - plan.age),
            });
            if (solver.recommendedExtraPct > 0) {
              setPlan((prev) => ({ ...prev, extraSavingPct: solver.recommendedExtraPct }));
            }
          }
          setActiveTab(tab);
        }}
        onOpenAuthModal={openAuth}
        onOpenPdpaModal={() => setPdpaModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <HeroShortcutBanner
        activeTab={activeTab}
        session={session}
        onShortcutSelect={handleShortcutSelect}
        onPromptRegister={() => openAuth('signup')}
      />

      <main className="main-workspace">
        <div className="container">
          {activeTab === 'cashflow' && (
            <CashflowTab
              isLoggedIn={Boolean(session)}
              age={plan.age}
              salary={plan.salary}
              monthlyExpense={plan.monthlyExpense}
              coopDebtRate={plan.coopDebtRate}
              currentGpfBalance={plan.currentGpfBalance}
              planAnnualReturnRate={selectedPlanObj.annualReturnRate}
              onUpdateFields={(patch) =>
                setPlan((prev) => ({
                  ...prev,
                  age: patch.age ?? prev.age,
                  salary: patch.salary ?? prev.salary,
                  monthlyExpense: patch.monthlyExpense ?? prev.monthlyExpense,
                  coopDebtRate: patch.coopDebtRate ?? prev.coopDebtRate,
                  currentGpfBalance: patch.currentGpfBalance ?? prev.currentGpfBalance,
                }))
              }
              onApplyToSimulator={handleApplyCashflowToSimulator}
              onSavePlan={handleSaveToAccount}
            />
          )}

          {activeTab === 'simulator' && (
            <SimulatorTab
              isLoggedIn={Boolean(session)}
              baseZeroExtraInput={baseZeroExtraInput}
              currentSimInput={currentSimInput}
              selectedPlanId={plan.selectedPlan}
              salaryRaiseBoosterOn={salaryRaiseBoosterOn}
              onUpdateSimulator={(patch) => {
                if (patch.crisisStressTest !== undefined) {
                  setCrisisStressTest(patch.crisisStressTest);
                }
                if (patch.salaryRaiseBoosterOn !== undefined) {
                  setSalaryRaiseBoosterOn(patch.salaryRaiseBoosterOn);
                }
                setPlan((prev) => ({
                  ...prev,
                  extraSavingPct: patch.extraSavingsPct ?? prev.extraSavingPct,
                  includeCompensation2Pct:
                    patch.includeCompensation2Pct ?? prev.includeCompensation2Pct,
                  includeGovPensionEstimate:
                    patch.includeGovPensionEstimate ?? prev.includeGovPensionEstimate,
                  targetRetirementIncome:
                    patch.monthlyGoal ?? prev.targetRetirementIncome,
                }));
              }}
              onSelectPlan={handleSelectPlan}
              onSavePlan={handleSaveToAccount}
              onGoToCheatSheet={() => setActiveTab('cheatsheet')}
            />
          )}

          {activeTab === 'cheatsheet' && (
            <CheatSheetTab
              userDisplayName={session?.fullName ?? null}
              input={currentSimInput}
              result={currentSimResult}
              selectedPlanId={plan.selectedPlan}
              savingPlan={savingPlan}
              onSaveToAccount={handleSaveToAccount}
              onCopyCheatSheet={handleCopyCheatSheet}
            />
          )}
        </div>
      </main>

      <footer className="clean-footer">
        <div
          className="container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <strong style={{ color: '#FFFFFF' }}>LIFE//SHIFT</strong> • พัฒนาโดยทีมหมวกฟาง (รหัสทีม GPF024A) — แพลตฟอร์มวิเคราะห์และวางแผนการเงินส่วนบุคคลสำหรับข้าราชการ ไม่จัดเก็บเลขประจำตัวประชาชนและรหัสผ่าน My GPF
          </div>
          <button
            type="button"
            className="utility-link-btn"
            onClick={() => setPdpaModalOpen(true)}
          >
            นโยบายและการจัดการข้อมูลส่วนบุคคล (PDPA)
          </button>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        initialView={authInitialView}
        currentPlanDraft={plan}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <PdpaModal
        isOpen={pdpaModalOpen}
        session={session}
        onClose={() => setPdpaModalOpen(false)}
        onExportJson={handleExportPdpaJson}
        onDeleteAccountPermanently={handleDeleteAccountPermanently}
        onOpenSignIn={() => openAuth('signin')}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default App;
