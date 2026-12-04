export type WorkspaceSection = 'home' | 'planning' | 'future' | 'invest' | 'report';

export type FontScale = 'sm' | 'md' | 'lg';

export type InvestmentPlanId = 'money_market' | 'fixed_income' | 'lifepath' | 'equity';

export type InstitutionalTopicId =
  | 'about_lifeshift'
  | 'mygpf_workflow'
  | 'team_gpf024a'
  | 'esg_framework'
  | 'security_sha256'
  | 'gpf_contact_1179'
  | 'salary_raise_calendar';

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
 * Explicitly excludes 13-digit National ID, bank account numbers, and My GPF passwords.
 */
export interface PersonalPlanData {
  fullName: string;
  email: string;
  age: number;
  yearsOfService: number;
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
  passwordHashHex: string;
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

/**
 * Authentic Thai Personal Income Tax (ภ.ง.ด.91) calculation breakdown.
 */
export interface TaxImpactSummary {
  annualGrossSalary: number;
  expenseDeduction: number; // 50% of salary capped at 100,000 THB
  personalAllowance: number; // 60,000 THB
  mandatoryGpfAnnual: number; // 3% mandatory GPF
  taxableIncomeBeforeExtra: number; // Net taxable income after mandatory 3% GPF
  extraGpfDeductibleAnnual: number; // Deductible extra GPF (total GPF capped at 500,000 THB)
  taxableIncomeAfterExtra: number;
  taxPayableBeforeExtra: number;
  taxPayableAfterExtra: number;
  marginalTaxRatePct: number; // 0% when taxableIncomeBeforeExtra <= 150,000
  extraAnnualTaxSaved: number; // Exact annual tax saved specifically from GPF extra savings
  extraMonthlyTaxSaved: number;
  totalGpfAnnualTaxSaved: number; // Total tax saved from mandatory 3% + extra % combined
  monthlyExtraGrossSaving: number;
  monthlyExtraNetCost: number;
  dailyExtraNetCost: number; // Exact (monthlyExtraGrossSaving - extraMonthlyTaxSaved) / 30
  grossMonthlyContribution: number; // Total 3% + extra %
  netMonthlyOutOfPocket: number;
  isTaxExemptBracket: boolean;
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
  currentServiceYears: number;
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
  pensionFormulaPercent: number; // Uncapped (serviceYears / 50) * 100
  pensionRatioPct: number; // Capped at 70%
  isPensionCappedAt70: boolean;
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
  extraAnnualTaxSavedTHB: number;
  incrementalMonthlyTaxSavedTHB: number;
  extraNetMonthlyCostTHB: number;
  dailyNetCostTHB: number;
  remainingSafetyBufferTHB: number;
  marginalTaxRatePct: number;
  isTaxExemptBracket: boolean;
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
