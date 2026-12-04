import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { HomeWorkspace } from './components/HomeWorkspace';
import { PlanningWorkspace } from './components/PlanningWorkspace';
import { FutureWorkspace } from './components/FutureWorkspace';
import { InvestWorkspace } from './components/InvestWorkspace';
import { ReportWorkspace } from './components/ReportWorkspace';
import { MegaFooter } from './components/MegaFooter';
import { AuthModal } from './components/AuthModal';
import { PdpaModal } from './components/PdpaModal';
import { InstitutionalInfoModal } from './components/InstitutionalInfoModal';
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
import { simulateRetirement } from './utils/gpfCalculator';
import type {
  AuthenticatedSession,
  FinancialInput,
  FontScale,
  InstitutionalTopicId,
  InvestmentPlanId,
  PersonalPlanData,
  ToastMessage,
  WorkspaceSection,
} from './types/lifeshift';

const VISITOR_DRAFT_KEY = 'lifeshift_enterprise_draft_v1';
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
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('home');
  const [crisisStressTest, setCrisisStressTest] = useState(false);
  const [salaryRaiseBoosterOn, setSalaryRaiseBoosterOn] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialView, setAuthInitialView] = useState<'signin' | 'signup'>('signin');
  const [pdpaModalOpen, setPdpaModalOpen] = useState(false);
  const [activeInfoTopic, setActiveInfoTopic] = useState<InstitutionalTopicId | null>(null);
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

  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', fontScale);
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, fontScale);
    } catch {
      // ignore
    }
  }, [fontScale]);

  useEffect(() => {
    restoreSessionWithPlan().then((restored) => {
      if (restored) {
        setSession(restored.session);
        setPlan({
          ...INITIAL_PERSONAL_PLAN,
          ...restored.plan,
        });
      }
    });
  }, []);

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

  const baseZeroExtraInput: FinancialInput = useMemo(
    () => ({
      currentAge: plan.age,
      retirementAge: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_AGE,
      currentSalary: plan.salary,
      salaryGrowthRate: GPF_RULES_CONFIG.DEFAULT_SALARY_GROWTH_RATE,
      inflationRate: GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE,
      yearsOfService: plan.yearsOfService,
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
    [plan]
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
    [
      baseZeroExtraInput,
      plan.extraSavingPct,
      selectedPlanObj,
      crisisStressTest,
      salaryRaiseBoosterOn,
    ]
  );

  const currentSimResult = useMemo(
    () => simulateRetirement(currentSimInput),
    [currentSimInput]
  );

  const handleNavigate = useCallback((section: WorkspaceSection, anchorId?: string) => {
    setActiveSection(section);
    if (anchorId) {
      window.setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openAuth = (view: 'signin' | 'signup') => {
    setAuthInitialView(view);
    setAuthModalOpen(true);
  };

  const handleUpdatePlan = (patch: Partial<PersonalPlanData>) => {
    setPlan((prev) => ({ ...prev, ...patch }));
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
    setPlan({ ...INITIAL_PERSONAL_PLAN, ...loadedPlan });
    pushToast(
      isNewRegistration
        ? `ลงทะเบียนสำเร็จ ยินดีต้อนรับคุณ ${nextSession.fullName}`
        : `เข้าสู่ระบบสำเร็จ ยินดีต้อนรับคุณ ${nextSession.fullName}`,
      isNewRegistration
        ? 'เข้ารหัสและจัดเก็บแผนการเงินส่วนบุคคลของคุณเรียบร้อยแล้ว'
        : 'โหลดข้อมูลแผนการเงินจากบัญชีของคุณเรียบร้อยแล้ว'
    );
  };

  const handleSignOut = async () => {
    await logoutCurrentUser();
    setSession(null);
    pushToast('ออกจากระบบสมาชิกเรียบร้อยแล้ว', undefined, 'info');
  };

  const handleExportPdpaJson = async () => {
    if (!session) {
      setPdpaModalOpen(true);
      return;
    }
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

    pushToast('ส่งออกข้อมูลส่วนบุคคล JSON สำเร็จ', `ดาวน์โหลดไฟล์ ${filename} เรียบร้อยแล้ว`);
  };

  const handleDeleteAccountPermanently = async () => {
    if (!session) return;
    await deleteUserAccountPermanently(session.userId);
    window.localStorage.removeItem(VISITOR_DRAFT_KEY);
    setSession(null);
    setPlan(INITIAL_PERSONAL_PLAN);
    setActiveSection('home');
    pushToast(
      'ลบบัญชีและทำลายข้อมูลส่วนบุคคลถาวรเรียบร้อยแล้ว',
      'ข้อมูลทั้งหมดถูกลบออกจากระบบตามสิทธิ PDPA',
      'info'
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

  const handleToggleSalaryBooster = () => {
    const next = !salaryRaiseBoosterOn;
    setSalaryRaiseBoosterOn(next);
    setPlan((prev) => ({
      ...prev,
      extraSavingPct: next
        ? Math.min(27, prev.extraSavingPct + 2)
        : Math.max(0, prev.extraSavingPct - 2),
    }));
  };

  const handleCopyReport = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast('คัดลอกสรุปแผนการเงินเรียบร้อยแล้ว', 'สามารถนำไปวางในข้อความหรือบันทึกส่วนตัวได้ทันที');
    } catch {
      pushToast('ไม่สามารถคัดลอกอัตโนมัติได้', 'กรุณาใช้ปุ่มพิมพ์รายงานแทน', 'warning');
    }
  };

  return (
    <div className="app-shell">
      <Header
        activeSection={activeSection}
        fontScale={fontScale}
        session={session}
        onChangeFontScale={setFontScale}
        onNavigate={handleNavigate}
        onOpenAuthModal={openAuth}
        onOpenPdpaModal={() => setPdpaModalOpen(true)}
        onSavePlanNow={handleSaveToAccount}
        onSignOut={handleSignOut}
      />

      {activeSection === 'home' && (
        <HomeWorkspace
          session={session}
          plan={plan}
          result={currentSimResult}
          onUpdatePlan={handleUpdatePlan}
          onNavigate={handleNavigate}
          onSaveOrRegister={handleSaveToAccount}
        />
      )}

      {activeSection === 'planning' && (
        <PlanningWorkspace
          isLoggedIn={Boolean(session)}
          plan={plan}
          planAnnualReturnRate={selectedPlanObj.annualReturnRate}
          onUpdatePlan={handleUpdatePlan}
          onApplySafeExtraToFuture={(recommendedPct) => {
            if (recommendedPct > 0) {
              setPlan((prev) => ({ ...prev, extraSavingPct: recommendedPct }));
            }
            handleNavigate('future', 'section-pension-sim');
            pushToast(
              `นำอัตราออมเพิ่ม ${recommendedPct}% ไปจำลองบำนาญและ กบข. แล้ว`,
              'ตรวจสอบรายได้รวมหลังเกษียณได้ทันที'
            );
          }}
          onSavePlan={handleSaveToAccount}
        />
      )}

      {activeSection === 'future' && (
        <FutureWorkspace
          isLoggedIn={Boolean(session)}
          plan={plan}
          baseZeroExtraInput={baseZeroExtraInput}
          currentSimInput={currentSimInput}
          salaryRaiseBoosterOn={salaryRaiseBoosterOn}
          onUpdatePlan={handleUpdatePlan}
          onToggleCrisis={setCrisisStressTest}
          onToggleSalaryBooster={handleToggleSalaryBooster}
          onSavePlan={handleSaveToAccount}
          onGoToInvest={() => handleNavigate('invest', 'section-plans-4')}
        />
      )}

      {activeSection === 'invest' && (
        <InvestWorkspace
          currentSimInput={currentSimInput}
          selectedPlanId={plan.selectedPlan}
          onSelectPlan={handleSelectPlan}
          onGoToReport={() => handleNavigate('report', 'section-executive-report')}
        />
      )}

      {activeSection === 'report' && (
        <ReportWorkspace
          memberDisplayName={session?.fullName ?? null}
          plan={plan}
          result={currentSimResult}
          savingPlan={savingPlan}
          onSaveToAccount={handleSaveToAccount}
          onCopySummary={handleCopyReport}
          onOpenPdpaModal={() => setPdpaModalOpen(true)}
        />
      )}

      <MegaFooter
        onNavigateSection={handleNavigate}
        onSelectPlanAndView={(planId) => {
          handleSelectPlan(planId);
          handleNavigate('invest', 'section-plans-4');
        }}
        onOpenTopicModal={(topic) => setActiveInfoTopic(topic)}
        onOpenPdpaModal={() => setPdpaModalOpen(true)}
        onExportJsonAction={handleExportPdpaJson}
      />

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

      <InstitutionalInfoModal
        topic={activeInfoTopic}
        onClose={() => setActiveInfoTopic(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default App;
