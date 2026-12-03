import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Header } from './components/Header';
import { CashflowTab } from './components/CashflowTab';
import { SimulatorTab } from './components/SimulatorTab';
import { CheatSheetTab } from './components/CheatSheetTab';
import { AuthModal } from './components/AuthModal';
import { ToastContainer } from './components/Toast';
import {
  GPF_PERSONA_PRESETS,
  GPF_RULES_CONFIG,
  getPersonaById,
  getPlanById,
} from './data/gpfConstants';
import {
  fetchMemberPlan,
  supabase,
  upsertMemberPlan,
  type MemberPlanRow,
} from './lib/supabase';
import {
  simulateRetirement,
  solveCashflowAndDebtComparison,
} from './utils/gpfCalculator';
import type {
  FinancialInput,
  InvestmentPlanId,
  PersonaSegmentId,
  ToastMessage,
  WorkspaceTab,
} from './types/lifeshift';

const LOCAL_DRAFT_KEY = 'lifeshift_plan_draft_v4';

interface PlanWorkingState {
  personaId: PersonaSegmentId;
  fullName: string;
  age: number;
  salary: number;
  monthlyExpense: number;
  coopDebtRate: number;
  currentGpfBalance: number;
  extraSavingPct: number;
  selectedPlanId: InvestmentPlanId;
  targetRetirementIncome: number;
  includeGovPensionEstimate: boolean;
  includeCompensation2Pct: boolean;
  crisisStressTest: boolean;
  salaryRaiseBoosterOn: boolean;
}

function createStateFromPersona(personaId: PersonaSegmentId): PlanWorkingState {
  const p = getPersonaById(personaId);
  return {
    personaId: p.id,
    fullName: '',
    age: p.age,
    salary: p.salary,
    monthlyExpense: p.monthlyExpense,
    coopDebtRate: p.coopDebtRate,
    currentGpfBalance: p.currentSavings,
    extraSavingPct: p.extraSavingsPct > 0 ? p.extraSavingsPct : 3,
    selectedPlanId: p.recommendedPlanId,
    targetRetirementIncome: p.monthlyGoal,
    includeGovPensionEstimate: true,
    includeCompensation2Pct: p.includeCompensation2Pct,
    crisisStressTest: false,
    salaryRaiseBoosterOn: false,
  };
}

function loadInitialPlanState(): PlanWorkingState {
  const fallback = createStateFromPersona('starter');
  try {
    const raw = window.localStorage.getItem(LOCAL_DRAFT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlanWorkingState>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export const App: React.FC = () => {
  const [planState, setPlanState] = useState<PlanWorkingState>(loadInitialPlanState);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('cashflow');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialView, setAuthInitialView] = useState<'signin' | 'signup'>('signin');
  const [savingToDb, setSavingToDb] = useState(false);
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

  // Persist Guest draft locally so refreshes never lose user inputs
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(planState));
    } catch {
      // ignore storage errors
    }
  }, [planState]);

  const hydrateFromDatabase = useCallback(
    async (user: User) => {
      const { data, error } = await fetchMemberPlan(user.id);
      if (error || !data) return;

      const validPlanId: InvestmentPlanId =
        data.selected_plan === 'money_market' ||
        data.selected_plan === 'fixed_income' ||
        data.selected_plan === 'lifepath' ||
        data.selected_plan === 'equity'
          ? data.selected_plan
          : 'lifepath';

      setPlanState((prev) => ({
        ...prev,
        fullName:
          data.full_name ||
          (user.user_metadata?.full_name as string | undefined) ||
          prev.fullName,
        age: Number(data.age) || prev.age,
        salary: Number(data.salary) || prev.salary,
        monthlyExpense: Number(data.monthly_expense) ?? prev.monthlyExpense,
        coopDebtRate: Number(data.coop_debt_rate) ?? prev.coopDebtRate,
        currentGpfBalance: Number(data.current_gpf_balance) ?? prev.currentGpfBalance,
        extraSavingPct: Number(data.extra_saving_pct) ?? prev.extraSavingPct,
        selectedPlanId: validPlanId,
        targetRetirementIncome:
          Number(data.target_retirement_income) || prev.targetRetirementIncome,
      }));
    },
    []
  );

  // Subscribe to real Supabase Auth session changes
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const currentUser = data.session?.user ?? null;
      setAuthUser(currentUser);
      if (currentUser) {
        hydrateFromDatabase(currentUser);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);
      if (nextUser) {
        hydrateFromDatabase(nextUser);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [hydrateFromDatabase]);

  const selectedPlan = useMemo(
    () => getPlanById(planState.selectedPlanId),
    [planState.selectedPlanId]
  );

  const estimatedServiceYearsNow = useMemo(
    () => Math.max(1, planState.age - 25),
    [planState.age]
  );

  // Baseline path (0% extra savings on Conservative/Fixed Income reference) so Tab 2 always shows clear comparison
  const baseZeroExtraInput: FinancialInput = useMemo(
    () => ({
      mode: authUser ? 'member' : 'guest',
      personaId: planState.personaId,
      currentAge: planState.age,
      retirementAge: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_AGE,
      currentSalary: planState.salary,
      salaryGrowthRate: GPF_RULES_CONFIG.DEFAULT_SALARY_GROWTH_RATE,
      inflationRate: GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE,
      yearsOfService: estimatedServiceYearsNow,
      currentSavings: planState.currentGpfBalance,
      basicMemberRate: GPF_RULES_CONFIG.BASIC_MEMBER_RATE,
      extraSavingsPct: 0,
      govMatchRate: GPF_RULES_CONFIG.GOV_MATCH_RATE,
      includeCompensation2Pct: planState.includeCompensation2Pct,
      annualReturnRate: 0.032,
      crisisShockFactor: 0.18,
      crisisStressTest: false,
      salaryRaiseAutoSaveRatio: 0,
      retirementYears: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_YEARS,
      postRetirementReturnRate: GPF_RULES_CONFIG.DEFAULT_POST_RETIREMENT_RETURN,
      monthlyGoal: planState.targetRetirementIncome,
      includeGovPensionEstimate: planState.includeGovPensionEstimate,
    }),
    [authUser, planState, estimatedServiceYearsNow]
  );

  const currentSimInput: FinancialInput = useMemo(
    () => ({
      ...baseZeroExtraInput,
      extraSavingsPct: planState.extraSavingPct,
      annualReturnRate: selectedPlan.annualReturnRate,
      crisisShockFactor: selectedPlan.crisisShockFactor,
      crisisStressTest: planState.crisisStressTest,
      salaryRaiseAutoSaveRatio: planState.salaryRaiseBoosterOn ? 0.25 : 0,
    }),
    [baseZeroExtraInput, planState, selectedPlan]
  );

  const currentSimResult = useMemo(
    () => simulateRetirement(currentSimInput),
    [currentSimInput]
  );

  const authenticatedDisplayName = useMemo(() => {
    if (!authUser) return null;
    if (planState.fullName.trim()) return planState.fullName.trim();
    const metaName = authUser.user_metadata?.full_name as string | undefined;
    if (metaName?.trim()) return metaName.trim();
    return authUser.email?.split('@')[0] ?? 'สมาชิก';
  }, [authUser, planState.fullName]);

  const draftPlanRowWithoutUserId: Omit<MemberPlanRow, 'user_id'> = useMemo(
    () => ({
      full_name: planState.fullName || authenticatedDisplayName || '',
      age: planState.age,
      salary: planState.salary,
      monthly_expense: planState.monthlyExpense,
      coop_debt_rate: planState.coopDebtRate,
      current_gpf_balance: planState.currentGpfBalance,
      extra_saving_pct: planState.extraSavingPct,
      selected_plan: planState.selectedPlanId,
      target_retirement_income: planState.targetRetirementIncome,
    }),
    [planState, authenticatedDisplayName]
  );

  const handleSelectPersona = (personaId: PersonaSegmentId) => {
    const next = createStateFromPersona(personaId);
    const solver = solveCashflowAndDebtComparison({
      salary: next.salary,
      monthlyExpense: next.monthlyExpense,
      coopDebtRatePct: next.coopDebtRate,
      planAnnualReturnRate: getPlanById(next.selectedPlanId).annualReturnRate,
      yearsToRetire: Math.max(1, 60 - next.age),
    });
    setPlanState({
      ...next,
      extraSavingPct: solver.recommendedExtraPct > 0 ? solver.recommendedExtraPct : 2,
    });
    const preset = GPF_PERSONA_PRESETS.find((p) => p.id === personaId);
    if (preset) {
      pushToast(`โหลดข้อมูลตัวอย่าง ${preset.shortSwitchLabelTh}`, preset.taglineTh, 'info');
    }
  };

  const handleApplyCashflowToSimulator = (recommendedExtraPct: number) => {
    const smartPct = recommendedExtraPct > 0 ? recommendedExtraPct : 2;
    setPlanState((prev) => ({
      ...prev,
      extraSavingPct: smartPct,
    }));
    setActiveTab('simulator');
    pushToast(
      `นำเพดานออมเพิ่ม ${smartPct}% เข้าสู่หน้าจำลองอนาคตแล้ว`,
      'ลองปรับแผนการลงทุนหรือเปิดบูสเตอร์รอบเงินเดือนขึ้นต่อได้ทันที'
    );
  };

  const handleSelectTab = (tab: WorkspaceTab) => {
    // Ensure smart recommended delta is pre-loaded if user jumps straight to Tab 2 with 0%
    if (tab === 'simulator' && planState.extraSavingPct === 0) {
      const solver = solveCashflowAndDebtComparison({
        salary: planState.salary,
        monthlyExpense: planState.monthlyExpense,
        coopDebtRatePct: planState.coopDebtRate,
        planAnnualReturnRate: selectedPlan.annualReturnRate,
        yearsToRetire: Math.max(1, 60 - planState.age),
      });
      setPlanState((prev) => ({
        ...prev,
        extraSavingPct: solver.recommendedExtraPct > 0 ? solver.recommendedExtraPct : 2,
      }));
    }
    setActiveTab(tab);
  };

  const handleSelectPlan = (planId: InvestmentPlanId) => {
    const plan = getPlanById(planId);
    setPlanState((prev) => ({ ...prev, selectedPlanId: planId }));
    pushToast(
      `เลือก "${plan.nameTh}" เรียบร้อยแล้ว`,
      `คาดการณ์ผลตอบแทนเฉลี่ย ${(plan.annualReturnRate * 100).toFixed(1)}% ต่อปี`
    );
  };

  const handleSaveToAccount = async () => {
    if (!authUser) {
      setAuthInitialView('signup');
      setAuthModalOpen(true);
      return;
    }

    setSavingToDb(true);
    try {
      const { error } = await upsertMemberPlan({
        user_id: authUser.id,
        ...draftPlanRowWithoutUserId,
      });

      if (error) {
        pushToast('ไม่สามารถบันทึกข้อมูลได้', error, 'warning');
        return;
      }

      pushToast(
        'บันทึกแผนของคุณลงบัญชีเรียบร้อยแล้ว',
        `ออมเพิ่ม ${planState.extraSavingPct}% • ${selectedPlan.nameTh}`
      );
    } finally {
      setSavingToDb(false);
    }
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    pushToast('ออกจากระบบเรียบร้อยแล้ว', 'คุณยังสามารถใช้งานโหมดทดลองต่อได้ทันที', 'info');
  };

  const handleCopyCheatSheet = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast('คัดลอกโพยตั้งค่า My GPF แล้ว', 'นำไปวางในโน้ตหรือแชตครอบครัวได้ทันที');
    } catch {
      pushToast('คัดลอกข้อความไม่สำเร็จ', 'กรุณาใช้ปุ่มพิมพ์ใบสรุปแทน', 'warning');
    }
  };

  const handleResetDefault = () => {
    window.localStorage.removeItem(LOCAL_DRAFT_KEY);
    setPlanState(createStateFromPersona('starter'));
    setActiveTab('cashflow');
    pushToast('รีเซ็ตตัวเลขกลับเป็นค่าเริ่มต้นแล้ว', undefined, 'info');
  };

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        activePersonaId={planState.personaId}
        authenticatedUserName={authenticatedDisplayName}
        onSelectTab={handleSelectTab}
        onSelectPersona={handleSelectPersona}
        onOpenAuthModal={() => {
          setAuthInitialView('signin');
          setAuthModalOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      <main className="main-workspace">
        <div className="container">
          {activeTab === 'cashflow' && (
            <CashflowTab
              age={planState.age}
              salary={planState.salary}
              monthlyExpense={planState.monthlyExpense}
              coopDebtRate={planState.coopDebtRate}
              currentGpfBalance={planState.currentGpfBalance}
              planAnnualReturnRate={selectedPlan.annualReturnRate}
              onUpdateFields={(patch) =>
                setPlanState((prev) => ({
                  ...prev,
                  age: patch.age ?? prev.age,
                  salary: patch.salary ?? prev.salary,
                  monthlyExpense: patch.monthlyExpense ?? prev.monthlyExpense,
                  coopDebtRate: patch.coopDebtRate ?? prev.coopDebtRate,
                  currentGpfBalance: patch.currentGpfBalance ?? prev.currentGpfBalance,
                }))
              }
              onApplyToSimulator={handleApplyCashflowToSimulator}
            />
          )}

          {activeTab === 'simulator' && (
            <SimulatorTab
              baseZeroExtraInput={baseZeroExtraInput}
              currentSimInput={currentSimInput}
              selectedPlanId={planState.selectedPlanId}
              salaryRaiseBoosterOn={planState.salaryRaiseBoosterOn}
              onUpdateSimulator={(patch) =>
                setPlanState((prev) => ({
                  ...prev,
                  extraSavingPct: patch.extraSavingsPct ?? prev.extraSavingPct,
                  includeCompensation2Pct:
                    patch.includeCompensation2Pct ?? prev.includeCompensation2Pct,
                  includeGovPensionEstimate:
                    patch.includeGovPensionEstimate ?? prev.includeGovPensionEstimate,
                  crisisStressTest: patch.crisisStressTest ?? prev.crisisStressTest,
                  salaryRaiseBoosterOn:
                    patch.salaryRaiseBoosterOn ?? prev.salaryRaiseBoosterOn,
                  targetRetirementIncome: patch.monthlyGoal ?? prev.targetRetirementIncome,
                }))
              }
              onSelectPlan={handleSelectPlan}
              onGoToCheatSheet={() => setActiveTab('cheatsheet')}
            />
          )}

          {activeTab === 'cheatsheet' && (
            <CheatSheetTab
              userDisplayName={authenticatedDisplayName}
              input={currentSimInput}
              result={currentSimResult}
              selectedPlanId={planState.selectedPlanId}
              savingToDb={savingToDb}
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
            <strong style={{ color: 'var(--navy)' }}>LIFE//SHIFT</strong> • ทีมหมวกฟาง (GPF024A) — เครื่องมือช่วยวิเคราะห์และวางแผนการเงินส่วนบุคคลสำหรับข้าราชการ (ไม่ขอเลขบัตรประชาชนและไม่ได้เชื่อมคำสั่งทำรายการจริงของ กบข.)
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleResetDefault}
          >
            รีเซ็ตค่าเริ่มต้น
          </button>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        initialView={authInitialView}
        draftPlanWithoutUserId={draftPlanRowWithoutUserId}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(title, desc) => pushToast(title, desc)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default App;
