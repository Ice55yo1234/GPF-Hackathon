export type UserMode = 'guest' | 'member';

export type WorkspaceTab = 'cashflow' | 'simulator' | 'cheatsheet';

export type InvestmentPlanId = 'money_market' | 'fixed_income' | 'lifepath' | 'equity';

export type PersonaSegmentId = 'starter' | 'builder' | 'protector';

export interface InvestmentPlan {
  id: InvestmentPlanId;
  nameTh: string;
  shortNameTh: string;
  annualReturnRate: number; // illustrative nominal annual return
  crisisShockFactor: number; // fraction of -20% market dip absorbed
  riskLevelTh: string;
  riskScore: 1 | 2 | 3 | 4;
  allocationSummaryTh: string;
  suitableForTh: string;
  isEsgSustainable?: boolean;
  esgBadgeTh?: string;
}

export interface GpfSavingsBreakdown {
  memberAccumulation: number;
  govContribution: number;
  initialAndCompensation: number;
  investmentBenefit: number;
}

export interface PersonaPreset {
  id: PersonaSegmentId;
  badgeTh: string;
  shortSwitchLabelTh: string;
  labelTh: string;
  taglineTh: string;
  age: number;
  salary: number;
  monthlyExpense: number;
  coopDebtRate: number; // % per year e.g. 5.5
  currentSavings: number;
  yearsOfService: number;
  extraSavingsPct: number;
  includeCompensation2Pct: boolean;
  monthlyGoal: number;
  recommendedPlanId: InvestmentPlanId;
  breakdown: GpfSavingsBreakdown;
}

export interface CashflowSolverResult {
  takeHomeAtBase3Pct: number;
  freeCashflowBeforeExtra: number;
  recommendedExtraPct: number;
  extraGrossMonthlyTHB: number;
  incrementalMonthlyTaxSavedTHB: number;
  extraNetMonthlyCostTHB: number;
  dailyNetCostTHB: number;
  remainingSafetyBufferTHB: number;
  marginalTaxRatePct: number;
  coopAnnualRatePct: number;
  gpfEffectiveAnnualPct: number;
  coop10YrBenefitPer1000: number;
  gpf10YrBenefitPer1000: number;
  winner: 'gpf' | 'coop' | 'split';
  verdictTitleTh: string;
  verdictDetailTh: string;
}

export interface MemberProfile {
  id: string;
  personaId: PersonaSegmentId;
  fullName: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  currentSalary: number;
  yearsOfService: number;
  currentSavings: number;
  savingsBreakdown: GpfSavingsBreakdown;
  extraSavingsPct: number;
  includeCompensation2Pct: boolean;
  retirementAge: number;
  retirementIncomeGoal: number;
  selectedPlanId: InvestmentPlanId;
  includeGovPensionEstimate: boolean;
  salaryGrowthRate: number;
  inflationRate: number;
}

export type LifeMilestoneId = 'housing' | 'parent_care' | 'child_education' | 'debt_free';

export interface LifeMilestone {
  id: LifeMilestoneId;
  startAge: number;
  endAge: number;
  titleTh: string;
  shortTh: string;
  descriptionTh: string;
  monthlyBurden: number; // THB/month outflow from take-home pay during [startAge, endAge)
  extraSavingsBoostPct: number; // extra GPF % redirected from freed cash from startAge onwards
  tone: 'burden' | 'relief';
  welfareTipTh: string; // civil servant welfare / liquidity tip
}

export interface LiquidityYearPoint {
  age: number;
  takeHome: number;
  burden: number;
  burdenRatioPct: number;
}

export interface MilestoneAnalysis {
  relevantMilestones: LifeMilestone[];
  liquidityTimeline: LiquidityYearPoint[];
  status: 'none' | 'comfortable' | 'tight' | 'stressed';
  peakAge: number;
  peakMonthlyBurden: number;
  peakTakeHome: number;
  peakBurdenRatioPct: number;
  stressStartAge: number | null;
  stressEndAge: number | null;
  emergencyFundTarget: number;
  pauseCostFund: number;
  pauseCostMonthlyToday: number;
  pauseCostIsHypothetical: boolean;
  debtFreeBoostFund: number;
  adviceTh: string[];
}

export type ScenarioId = 'baseline' | 'step_up' | 'optimal';

export interface ScenarioDefinition {
  id: ScenarioId;
  titleTh: string;
  subtitleTh: string;
  extraPctDelta: number;
  raiseNudgeRatio: number;
  planOverride?: InvestmentPlanId;
}

export interface ScenarioResult {
  definition: ScenarioDefinition;
  input: FinancialInput;
  result: SimulationResult;
  planId: InvestmentPlanId;
  planNameTh: string;
  isEsg: boolean;
  totalMemberPct: number;
  monthlyContributionNow: number;
  netMonthlyCostNow: number;
  fundDeltaVsBaseline: number;
  monthlyTodayDeltaVsBaseline: number;
  crisisDipPercent: number;
}

export interface FinancialInput {
  mode: UserMode;
  personaId?: PersonaSegmentId;
  currentAge: number;
  retirementAge: number;
  currentSalary: number;
  salaryGrowthRate: number;
  inflationRate: number;
  yearsOfService: number;
  currentSavings: number;
  basicMemberRate: number;
  extraSavingsPct: number;
  govMatchRate: number;
  includeCompensation2Pct: boolean;
  annualReturnRate: number;
  crisisShockFactor: number;
  crisisStressTest: boolean;
  salaryRaiseAutoSaveRatio: number;
  retirementYears: number;
  postRetirementReturnRate: number;
  monthlyGoal: number;
  includeGovPensionEstimate: boolean;
  savingsBreakdown?: GpfSavingsBreakdown;
  milestones?: LifeMilestone[];
  pauseExtraAgeRanges?: Array<[number, number]>; // [fromAge, toAgeExclusive]
}

export interface TaxImpactSummary {
  annualTaxableIncomeEstimate: number;
  annualDeductibleGpfContribution: number;
  marginalTaxRatePct: number;
  estimatedAnnualTaxSaved: number;
  estimatedMonthlyTaxSaved: number;
  grossMonthlyContribution: number;
  netMonthlyOutOfPocket: number;
}

export interface YearlyProjectionPoint {
  yearIndex: number;
  age: number;
  projectedSalary: number;
  effectiveMemberRatePct: number;
  existingPrincipal: number;
  memberContribCumulative: number;
  govMatchCumulative: number;
  investmentReturnCumulative: number;
  totalFund: number;
  totalFundTodayValue: number;
}

export interface ActionStep {
  stepNumber: number;
  titleTh: string;
  descriptionTh: string;
  impactTh: string;
  priority: 'high' | 'medium' | 'info';
}

export interface SimulationResult {
  yearsToRetire: number;
  projectedServiceYears: number;
  projectedFinalSalary: number;
  projectedAvgLast60Salary: number;
  timeline: YearlyProjectionPoint[];
  existingBalanceAtStart: number;
  totalMemberContributions: number;
  totalGovMatchContributions: number;
  totalInvestmentReturn: number;
  totalProjectedFund: number;
  totalProjectedFundTodayValue: number;
  crisisImpactAmount: number;
  monthlyDrawdownNominal: number;
  monthlyDrawdownTodayValue: number;
  estimatedGovPensionNominal: number;
  estimatedGovPensionTodayValue: number;
  totalProjectedMonthlyNominal: number;
  totalProjectedMonthlyTodayValue: number;
  monthlyGap: number;
  monthlySurplus: number;
  requiredTotalFundTodayValue: number;
  fundingRatioPercent: number;
  requiredExtraSavingsPct: number;
  requiredExtraMonthlyTHB: number;
  taxImpact: TaxImpactSummary;
  pensionRatioPct: number; // pension as % of avg last-60-month salary (cap 70%)
  pensionShareOfIncomePct: number; // pension share of total monthly retirement income
  status: 'surplus' | 'near_target' | 'gap';
  actionSteps: ActionStep[];
}

export interface PlanComparisonItem {
  plan: InvestmentPlan;
  totalProjectedFund: number;
  totalProjectedMonthlyTodayValue: number;
  monthlyGap: number;
  fundingRatioPercent: number;
  crisisStressedFund: number;
  crisisDipPercent: number;
}

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  tone?: 'success' | 'info' | 'warning';
}
