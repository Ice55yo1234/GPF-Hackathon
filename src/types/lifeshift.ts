export type WorkspaceTab = 'cashflow' | 'simulator' | 'cheatsheet';

export type FontScale = 'sm' | 'md' | 'lg';

export type InvestmentPlanId = 'money_market' | 'fixed_income' | 'lifepath' | 'equity';

export interface InvestmentPlan {
  id: InvestmentPlanId;
  nameTh: string;
  shortNameTh: string;
  annualReturnRate: number;
  crisisShockFactor: number;
  riskLevelTh: string;
  riskScore: 1 | 2 | 3 | 4;
  allocationSummaryTh: string;
  suitableForTh: string;
  isEsgSustainable?: boolean;
  esgBadgeTh?: string;
}

/**
 * Strictly minimized personal planning dataset (PDPA Privacy-by-Design).
 * Explicitly excludes 13-digit National ID, bank account numbers, and My GPF credentials.
 */
export interface PersonalPlanData {
  fullName: string;
  email: string;
  age: number;
  salary: number;
  monthlyExpense: number;
  coopDebtRate: number;
  currentGpfBalance: number;
  extraSavingPct: number;
  selectedPlan: InvestmentPlanId;
  targetRetirementIncome: number;
  includeGovPensionEstimate: boolean;
  includeCompensation2Pct: boolean;
}

export interface StoredUserAccount {
  userId: string;
  fullName: string;
  email: string;
  passwordSaltHex: string;
  passwordHashHex: string; // Web Crypto SHA-256(salt + ':' + password)
  pdpaConsented: boolean;
  pdpaConsentedAt: string;
  pdpaConsentVersion: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthenticatedSession {
  userId: string;
  email: string;
  fullName: string;
  signedInAt: string;
}

export interface FinancialInput {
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
  pensionRatioPct: number;
  pensionShareOfIncomePct: number;
  status: 'surplus' | 'near_target' | 'gap';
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

export interface CashflowSolverResult {
  takeHomeAtBase3Pct: number;
  freeCashflowBeforeExtra: number;
  recommendedExtraPct: number;
  extraGrossMonthlyTHB: number;
  govBaseMonthlyMatchTHB: number;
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

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  tone?: 'success' | 'info' | 'warning';
}
