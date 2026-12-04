import {
  GPF_RULES_CONFIG,
  INVESTMENT_PLANS,
  PENSION_RULES,
  THAI_PIT_BRACKETS,
  getPlanById,
} from '../data/gpfConstants.ts';
import type {
  CashflowSolverResult,
  FinancialInput,
  PlanComparisonItem,
  SimulationResult,
  TaxImpactSummary,
  YearlyProjectionPoint,
} from '../types/lifeshift';

/**
 * Institutional Thai Civil Servant Financial, Tax (ภ.ง.ด.91) & CGD Pension Engine.
 * Pure TypeScript module reusable across Web Platform and Mobile App.
 */

export function calculateThaiIncomeTax(netTaxableIncome: number): number {
  if (netTaxableIncome <= 150_000) return 0;
  let tax = 0;
  let prevCap = 0;
  for (const bracket of THAI_PIT_BRACKETS) {
    if (netTaxableIncome <= prevCap) break;
    const taxableInBracket = Math.min(netTaxableIncome, bracket.upTo) - prevCap;
    tax += taxableInBracket * bracket.rate;
    prevCap = bracket.upTo;
  }
  return Math.max(0, tax);
}

/**
 * Returns the marginal Thai PIT rate at a given net taxable income.
 * Strictly returns 0 whenever netTaxableIncome <= 150,000 THB (tax-exempt tier).
 */
export function getMarginalTaxRate(netTaxableIncome: number): number {
  if (netTaxableIncome <= 150_000) return 0;
  for (const bracket of THAI_PIT_BRACKETS) {
    if (netTaxableIncome <= bracket.upTo) {
      return bracket.rate;
    }
  }
  return 0.35;
}

/**
 * Authentic P.N.D. 91 (ภ.ง.ด.91) progressive tax & GPF extra savings deduction calculator:
 * 1) Annual Salary
 * 2) Less 50% expense deduction (capped at 100,000 THB)
 * 3) Less 60,000 THB personal allowance
 * 4) Less existing mandatory 3% GPF contribution
 * -> Taxable Income Before Extra Savings
 * 5) Less Extra GPF Saving (total GPF deduction capped at 500,000 THB/year)
 * -> Exact Annual Tax Saved & Exact Daily Net Cost = (Monthly Extra Saving - Monthly Tax Saved) / 30
 */
export function estimateGpfTaxImpact(
  monthlySalary: number,
  basicMemberRate: number = GPF_RULES_CONFIG.BASIC_MEMBER_RATE,
  extraSavingsPct: number = 0
): TaxImpactSummary {
  const safeMonthlySalary = Math.max(0, monthlySalary);
  const clampedBasicRate = Math.max(0, Math.min(0.3, basicMemberRate));
  const clampedExtraPct = Math.max(
    0,
    Math.min(GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT, extraSavingsPct)
  );
  const effectiveTotalMemberRate = Math.min(0.3, clampedBasicRate + clampedExtraPct / 100);
  const actualExtraRate = Math.max(0, effectiveTotalMemberRate - clampedBasicRate);

  const annualGrossSalary = safeMonthlySalary * 12;
  const expenseDeduction = Math.min(
    GPF_RULES_CONFIG.EXPENSE_DEDUCTION_MAX_THB,
    annualGrossSalary * GPF_RULES_CONFIG.EXPENSE_DEDUCTION_RATE
  );
  const personalAllowance = GPF_RULES_CONFIG.PERSONAL_ALLOWANCE_THB;

  const mandatoryGpfAnnual = Math.min(
    GPF_RULES_CONFIG.GPF_TAX_DEDUCTION_CAP_THB,
    annualGrossSalary * clampedBasicRate
  );

  const taxableIncomeBeforeAnyGpf = Math.max(
    0,
    annualGrossSalary - expenseDeduction - personalAllowance
  );
  const taxableIncomeBeforeExtra = Math.max(
    0,
    taxableIncomeBeforeAnyGpf - mandatoryGpfAnnual
  );

  const remainingDeductionCap = Math.max(
    0,
    GPF_RULES_CONFIG.GPF_TAX_DEDUCTION_CAP_THB - mandatoryGpfAnnual
  );
  const extraGpfDeductibleAnnual = Math.min(
    remainingDeductionCap,
    annualGrossSalary * actualExtraRate
  );

  const taxableIncomeAfterExtra = Math.max(
    0,
    taxableIncomeBeforeExtra - extraGpfDeductibleAnnual
  );

  const taxBeforeAnyGpf = calculateThaiIncomeTax(taxableIncomeBeforeAnyGpf);
  const taxPayableBeforeExtra = calculateThaiIncomeTax(taxableIncomeBeforeExtra);
  const taxPayableAfterExtra = calculateThaiIncomeTax(taxableIncomeAfterExtra);

  // Strictly zero extra tax saved if taxableIncomeBeforeExtra <= 150,000 THB
  const exactExtraAnnualTaxSaved =
    taxableIncomeBeforeExtra <= 150_000
      ? 0
      : Math.max(0, taxPayableBeforeExtra - taxPayableAfterExtra);

  const extraMonthlyTaxSavedExact = exactExtraAnnualTaxSaved / 12;
  const monthlyExtraGrossSavingExact = safeMonthlySalary * actualExtraRate;
  const monthlyExtraNetCostExact = Math.max(
    0,
    monthlyExtraGrossSavingExact - extraMonthlyTaxSavedExact
  );
  const dailyExtraNetCostExact = monthlyExtraNetCostExact / 30;

  const totalGpfAnnualTaxSaved = Math.max(0, taxBeforeAnyGpf - taxPayableAfterExtra);
  const grossMonthlyContribution = safeMonthlySalary * effectiveTotalMemberRate;
  const netMonthlyOutOfPocket = Math.max(
    0,
    grossMonthlyContribution - totalGpfAnnualTaxSaved / 12
  );

  const marginalTaxRatePct = Math.round(
    getMarginalTaxRate(taxableIncomeBeforeExtra) * 100
  );

  return {
    annualGrossSalary: Math.round(annualGrossSalary),
    expenseDeduction: Math.round(expenseDeduction),
    personalAllowance,
    mandatoryGpfAnnual: Math.round(mandatoryGpfAnnual),
    taxableIncomeBeforeExtra: Math.round(taxableIncomeBeforeExtra),
    extraGpfDeductibleAnnual: Math.round(extraGpfDeductibleAnnual),
    taxableIncomeAfterExtra: Math.round(taxableIncomeAfterExtra),
    taxPayableBeforeExtra: Math.round(taxPayableBeforeExtra),
    taxPayableAfterExtra: Math.round(taxPayableAfterExtra),
    marginalTaxRatePct,
    extraAnnualTaxSaved: Math.round(exactExtraAnnualTaxSaved),
    extraMonthlyTaxSaved: Math.round(extraMonthlyTaxSavedExact),
    totalGpfAnnualTaxSaved: Math.round(totalGpfAnnualTaxSaved),
    monthlyExtraGrossSaving: Math.round(monthlyExtraGrossSavingExact),
    monthlyExtraNetCost: Math.round(monthlyExtraNetCostExact),
    dailyExtraNetCost: Math.round(dailyExtraNetCostExact),
    grossMonthlyContribution: Math.round(grossMonthlyContribution),
    netMonthlyOutOfPocket: Math.round(netMonthlyOutOfPocket),
    isTaxExemptBracket: taxableIncomeBeforeExtra <= 150_000,
  };
}

export function estimateMonthlyTakeHome(
  monthlySalary: number,
  basicMemberRate: number = GPF_RULES_CONFIG.BASIC_MEMBER_RATE,
  extraSavingsPct: number = 0
): number {
  const safeSalary = Math.max(0, monthlySalary);
  const taxSummary = estimateGpfTaxImpact(safeSalary, basicMemberRate, extraSavingsPct);
  const monthlyTax = taxSummary.taxPayableAfterExtra / 12;
  return Math.max(0, safeSalary - taxSummary.grossMonthlyContribution - monthlyTax);
}

export function calculateMonthlyDrawdownFromLumpSum(
  lumpSum: number,
  years: number,
  annualRate: number
): number {
  if (lumpSum <= 0 || years <= 0) return 0;
  const months = years * 12;
  const r = annualRate / 12;
  if (r <= 0) return lumpSum / months;
  return (lumpSum * r) / (1 - Math.pow(1 + r, -months));
}

export function calculateRequiredLumpSumForMonthlyPayout(
  monthlyPayout: number,
  years: number,
  annualRate: number
): number {
  if (monthlyPayout <= 0 || years <= 0) return 0;
  const months = years * 12;
  const r = annualRate / 12;
  if (r <= 0) return monthlyPayout * months;
  return monthlyPayout * ((1 - Math.pow(1 + r, -months)) / r);
}

/**
 * Comptroller General's Department (กรมบัญชีกลาง) Civil Servant Pension Formula for GPF Members:
 * Monthly Pension = (Final 60-Month Average Salary × Total Service Years) / 50
 * Strictly capped at 70% of Final 60-Month Average Salary (and never exceeding 70% of final salary).
 */
export function estimateCivilServantPension(
  avgLast60Salary: number,
  totalServiceYears: number,
  finalSalary?: number
): number {
  if (avgLast60Salary <= 0 || totalServiceYears <= 0) return 0;
  const rawPension = (avgLast60Salary * totalServiceYears) / PENSION_RULES.DIVISOR;
  const capAvg60 = avgLast60Salary * PENSION_RULES.MAX_RATIO;
  const capFinal = finalSalary && finalSalary > 0 ? finalSalary * PENSION_RULES.MAX_RATIO : capAvg60;
  return Math.min(rawPension, capAvg60, capFinal);
}

export function getPensionRatio(totalServiceYears: number): number {
  return Math.min(PENSION_RULES.MAX_RATIO, Math.max(0, totalServiceYears) / PENSION_RULES.DIVISOR);
}

function runCoreProjection(
  input: FinancialInput,
  overrideExtraSavingsPct?: number,
  overrideStressTest?: boolean
): {
  timeline: YearlyProjectionPoint[];
  finalSalary: number;
  avgLast60Salary: number;
  totalMemberContributions: number;
  totalGovMatchContributions: number;
  totalInvestmentReturn: number;
  totalFund: number;
  crisisImpactAmount: number;
} {
  const yearsToRetire = Math.max(0, Math.round(input.retirementAge - input.currentAge));
  const monthlyRate = input.annualReturnRate / 12;
  const inflationRate = input.inflationRate ?? GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE;

  const baseExtraPct = Math.max(
    0,
    Math.min(
      GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT,
      overrideExtraSavingsPct ?? input.extraSavingsPct
    )
  );
  const basicRate = input.basicMemberRate ?? GPF_RULES_CONFIG.BASIC_MEMBER_RATE;
  const govBaseMatch = input.govMatchRate ?? GPF_RULES_CONFIG.GOV_MATCH_RATE;
  const govCompRate = input.includeCompensation2Pct ? GPF_RULES_CONFIG.COMPENSATION_RATE : 0;
  const totalGovRate = govBaseMatch + govCompRate;

  const applyStress = overrideStressTest ?? input.crisisStressTest;
  const crisisYearIndex = yearsToRetire >= 4 ? yearsToRetire - 3 : Math.max(1, yearsToRetire);
  const effectiveDipFraction =
    GPF_RULES_CONFIG.CRISIS_MARKET_DIP_RATE * Math.max(0.05, Math.min(1, input.crisisShockFactor));

  let balance = Math.max(0, input.currentSavings);
  let memberCum = 0;
  let govCum = 0;
  let currentSalary = Math.max(0, input.currentSalary);
  let extraPctCurrentYear = baseExtraPct;
  let crisisImpactAmount = 0;
  const monthlyPaychecks: number[] = [];

  const timeline: YearlyProjectionPoint[] = [
    {
      yearIndex: 0,
      age: input.currentAge,
      projectedSalary: Math.round(currentSalary),
      effectiveMemberRatePct: Number((basicRate * 100 + extraPctCurrentYear).toFixed(1)),
      existingPrincipal: Math.round(balance),
      memberContribCumulative: 0,
      govMatchCumulative: 0,
      investmentReturnCumulative: 0,
      totalFund: Math.round(balance),
      totalFundTodayValue: Math.round(balance),
    },
  ];

  for (let y = 1; y <= yearsToRetire; y++) {
    if (y > 1) {
      const prevSalary = currentSalary;
      currentSalary = currentSalary * (1 + input.salaryGrowthRate);
      if (input.salaryRaiseAutoSaveRatio > 0 && currentSalary > prevSalary) {
        const currentSaveTHB = prevSalary * ((basicRate * 100 + extraPctCurrentYear) / 100);
        const raiseAmount = currentSalary - prevSalary;
        const nextSaveTHB = currentSaveTHB + raiseAmount * input.salaryRaiseAutoSaveRatio;
        const nextTotalPct = Math.min(
          GPF_RULES_CONFIG.MAX_TOTAL_MEMBER_PCT,
          (nextSaveTHB / currentSalary) * 100
        );
        extraPctCurrentYear = Math.max(extraPctCurrentYear, nextTotalPct - basicRate * 100);
      }
    }

    const effectiveMemberRate = Math.min(0.3, basicRate + extraPctCurrentYear / 100);
    const monthlyMemberContrib = currentSalary * effectiveMemberRate;
    const monthlyGovContrib = currentSalary * totalGovRate;

    for (let m = 0; m < 12; m++) {
      monthlyPaychecks.push(currentSalary);
      balance = (balance + monthlyMemberContrib + monthlyGovContrib) * (1 + monthlyRate);
      memberCum += monthlyMemberContrib;
      govCum += monthlyGovContrib;
    }

    if (applyStress && y === crisisYearIndex) {
      const drop = balance * effectiveDipFraction;
      crisisImpactAmount = drop;
      balance = Math.max(0, balance - drop);
    }

    const totalPrincipal = input.currentSavings + memberCum + govCum;
    const invReturn = Math.max(0, balance - totalPrincipal);
    const discountFactor = Math.pow(1 + inflationRate, y);

    timeline.push({
      yearIndex: y,
      age: input.currentAge + y,
      projectedSalary: Math.round(currentSalary),
      effectiveMemberRatePct: Number((effectiveMemberRate * 100).toFixed(1)),
      existingPrincipal: Math.round(input.currentSavings),
      memberContribCumulative: Math.round(memberCum),
      govMatchCumulative: Math.round(govCum),
      investmentReturnCumulative: Math.round(invReturn),
      totalFund: Math.round(balance),
      totalFundTodayValue: Math.round(balance / discountFactor),
    });
  }

  const last60Months =
    monthlyPaychecks.length > 0
      ? monthlyPaychecks.slice(-PENSION_RULES.AVERAGE_MONTHS)
      : [currentSalary];
  const avgLast60Salary =
    last60Months.reduce((sum, s) => sum + s, 0) / Math.max(1, last60Months.length);

  const totalPrincipal = input.currentSavings + memberCum + govCum;
  const totalInvestmentReturn = Math.max(0, balance - totalPrincipal);

  return {
    timeline,
    finalSalary: currentSalary,
    avgLast60Salary,
    totalMemberContributions: memberCum,
    totalGovMatchContributions: govCum,
    totalInvestmentReturn,
    totalFund: balance,
    crisisImpactAmount,
  };
}

function solveRequiredExtraPct(input: FinancialInput, currentMonthlyGapTodayValue: number): number {
  if (currentMonthlyGapTodayValue <= 0) return 0;
  const yearsToRetire = Math.max(0, Math.round(input.retirementAge - input.currentAge));
  if (yearsToRetire === 0) return 0;

  const inflationFactor = Math.pow(
    1 + (input.inflationRate ?? GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE),
    yearsToRetire
  );
  const maxAllowedExtra = GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT - input.extraSavingsPct;
  if (maxAllowedExtra <= 0) return 0;

  const totalServiceYears = Math.max(0, input.yearsOfService + yearsToRetire);
  let low = 0;
  let high = maxAllowedExtra;

  const maxTest = runCoreProjection(input, GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT);
  const maxPension = input.includeGovPensionEstimate
    ? estimateCivilServantPension(maxTest.avgLast60Salary, totalServiceYears, maxTest.finalSalary)
    : 0;
  const maxMonthlyToday =
    (calculateMonthlyDrawdownFromLumpSum(
      maxTest.totalFund,
      input.retirementYears,
      input.postRetirementReturnRate
    ) +
      maxPension) /
    inflationFactor;

  if (maxMonthlyToday < input.monthlyGoal) {
    return Number(maxAllowedExtra.toFixed(1));
  }

  for (let i = 0; i < 32; i++) {
    const mid = (low + high) / 2;
    const proj = runCoreProjection(input, input.extraSavingsPct + mid);
    const pension = input.includeGovPensionEstimate
      ? estimateCivilServantPension(proj.avgLast60Salary, totalServiceYears, proj.finalSalary)
      : 0;
    const monthlyToday =
      (calculateMonthlyDrawdownFromLumpSum(
        proj.totalFund,
        input.retirementYears,
        input.postRetirementReturnRate
      ) +
        pension) /
      inflationFactor;

    if (monthlyToday >= input.monthlyGoal) {
      high = mid;
    } else {
      low = mid;
    }
  }

  return Math.ceil(high * 2) / 2;
}

export function simulateRetirement(input: FinancialInput): SimulationResult {
  const yearsToRetire = Math.max(0, Math.round(input.retirementAge - input.currentAge));
  const currentServiceYears = Math.max(0, input.yearsOfService);
  const projectedServiceYears = currentServiceYears + yearsToRetire;
  const inflationRate = input.inflationRate ?? GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE;
  const inflationFactor = Math.pow(1 + inflationRate, yearsToRetire);

  const core = runCoreProjection(input);

  const monthlyDrawdownNominal = calculateMonthlyDrawdownFromLumpSum(
    core.totalFund,
    input.retirementYears,
    input.postRetirementReturnRate
  );

  const estimatedGovPensionNominal = input.includeGovPensionEstimate
    ? estimateCivilServantPension(core.avgLast60Salary, projectedServiceYears, core.finalSalary)
    : 0;

  const totalProjectedMonthlyNominal = monthlyDrawdownNominal + estimatedGovPensionNominal;

  const monthlyDrawdownTodayValue = monthlyDrawdownNominal / inflationFactor;
  const estimatedGovPensionTodayValue = estimatedGovPensionNominal / inflationFactor;
  const totalProjectedMonthlyTodayValue = totalProjectedMonthlyNominal / inflationFactor;

  const rawGapToday = input.monthlyGoal - totalProjectedMonthlyTodayValue;
  const monthlyGap = Math.max(0, Math.round(rawGapToday));
  const monthlySurplus = Math.max(0, Math.round(-rawGapToday));

  const targetMonthlyFromFundToday = Math.max(
    0,
    input.monthlyGoal - estimatedGovPensionTodayValue
  );
  const requiredTotalFundTodayValue = Math.round(
    calculateRequiredLumpSumForMonthlyPayout(
      targetMonthlyFromFundToday,
      input.retirementYears,
      input.postRetirementReturnRate
    )
  );

  const totalProjectedFundTodayValue = Math.round(core.totalFund / inflationFactor);
  const fundingRatioPercent =
    input.monthlyGoal > 0
      ? Math.min(250, (totalProjectedMonthlyTodayValue / input.monthlyGoal) * 100)
      : 100;

  const requiredExtraSavingsPct = solveRequiredExtraPct(input, monthlyGap);
  const requiredExtraMonthlyTHB = Math.round(
    (input.currentSalary * requiredExtraSavingsPct) / 100
  );

  const taxImpact = estimateGpfTaxImpact(
    input.currentSalary,
    input.basicMemberRate,
    input.extraSavingsPct
  );

  const status: SimulationResult['status'] =
    monthlyGap === 0 ? 'surplus' : fundingRatioPercent >= 85 ? 'near_target' : 'gap';

  const uncappedPct = (projectedServiceYears / PENSION_RULES.DIVISOR) * 100;
  const pensionRatioPct = Math.round(getPensionRatio(projectedServiceYears) * 100);
  const isPensionCappedAt70 = uncappedPct > 70;
  const pensionShareOfIncomePct =
    totalProjectedMonthlyNominal > 0
      ? Math.round((estimatedGovPensionNominal / totalProjectedMonthlyNominal) * 100)
      : 0;

  return {
    yearsToRetire,
    currentServiceYears,
    projectedServiceYears,
    projectedFinalSalary: Math.round(core.finalSalary),
    projectedAvgLast60Salary: Math.round(core.avgLast60Salary),
    timeline: core.timeline,
    existingBalanceAtStart: Math.round(input.currentSavings),
    totalMemberContributions: Math.round(core.totalMemberContributions),
    totalGovMatchContributions: Math.round(core.totalGovMatchContributions),
    totalInvestmentReturn: Math.round(core.totalInvestmentReturn),
    totalProjectedFund: Math.round(core.totalFund),
    totalProjectedFundTodayValue,
    crisisImpactAmount: Math.round(core.crisisImpactAmount),
    monthlyDrawdownNominal: Math.round(monthlyDrawdownNominal),
    monthlyDrawdownTodayValue: Math.round(monthlyDrawdownTodayValue),
    estimatedGovPensionNominal: Math.round(estimatedGovPensionNominal),
    estimatedGovPensionTodayValue: Math.round(estimatedGovPensionTodayValue),
    totalProjectedMonthlyNominal: Math.round(totalProjectedMonthlyNominal),
    totalProjectedMonthlyTodayValue: Math.round(totalProjectedMonthlyTodayValue),
    monthlyGap,
    monthlySurplus,
    requiredTotalFundTodayValue,
    fundingRatioPercent,
    requiredExtraSavingsPct,
    requiredExtraMonthlyTHB,
    taxImpact,
    pensionFormulaPercent: Number(uncappedPct.toFixed(1)),
    pensionRatioPct,
    isPensionCappedAt70,
    pensionShareOfIncomePct,
    status,
  };
}

export function buildRecommendedInput(input: FinancialInput): FinancialInput {
  const baseSim = simulateRetirement(input);
  const lifePath = getPlanById('lifepath');
  const shouldUpgradePlan =
    baseSim.yearsToRetire >= 8 && input.annualReturnRate < lifePath.annualReturnRate;

  const recommendedExtraPct =
    baseSim.monthlyGap > 0
      ? Math.min(
          GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT,
          input.extraSavingsPct + Math.max(2, Math.min(8, baseSim.requiredExtraSavingsPct))
        )
      : Math.min(GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT, input.extraSavingsPct + 2);

  return {
    ...input,
    extraSavingsPct: recommendedExtraPct,
    annualReturnRate: shouldUpgradePlan ? lifePath.annualReturnRate : input.annualReturnRate,
    crisisShockFactor: shouldUpgradePlan ? lifePath.crisisShockFactor : input.crisisShockFactor,
    salaryRaiseAutoSaveRatio: Math.max(input.salaryRaiseAutoSaveRatio, 0.25),
  };
}

export function compareInvestmentPlans(input: FinancialInput): PlanComparisonItem[] {
  return INVESTMENT_PLANS.map((plan) => {
    const baseInput: FinancialInput = {
      ...input,
      annualReturnRate: plan.annualReturnRate,
      crisisShockFactor: plan.crisisShockFactor,
      crisisStressTest: false,
    };
    const sim = simulateRetirement(baseInput);
    const stressed = simulateRetirement({ ...baseInput, crisisStressTest: true });
    const dipPercent =
      sim.totalProjectedFund > 0
        ? ((sim.totalProjectedFund - stressed.totalProjectedFund) / sim.totalProjectedFund) * 100
        : 0;

    return {
      plan,
      totalProjectedFund: sim.totalProjectedFund,
      totalProjectedMonthlyTodayValue: sim.totalProjectedMonthlyTodayValue,
      monthlyGap: sim.monthlyGap,
      fundingRatioPercent: sim.fundingRatioPercent,
      crisisStressedFund: stressed.totalProjectedFund,
      crisisDipPercent: Number(dipPercent.toFixed(1)),
    };
  });
}

export function solveCashflowAndDebtComparison(params: {
  salary: number;
  monthlyExpense: number;
  coopDebtRatePct: number;
  planAnnualReturnRate: number;
  yearsToRetire: number;
}): CashflowSolverResult {
  const salary = Math.max(0, params.salary);
  const monthlyExpense = Math.max(0, params.monthlyExpense);
  const coopAnnualRatePct = Math.max(0, Math.min(25, params.coopDebtRatePct));
  const planReturnRate = Math.max(0.01, params.planAnnualReturnRate);
  const horizonYears = Math.max(5, Math.min(35, params.yearsToRetire));

  const takeHomeAtBase3Pct = Math.round(estimateMonthlyTakeHome(salary, 0.03, 0));
  const freeCashflowBeforeExtra = Math.max(0, takeHomeAtBase3Pct - monthlyExpense);
  const govBaseMonthlyMatchTHB = Math.round(salary * GPF_RULES_CONFIG.GOV_MATCH_RATE);

  let rawSafePct = 0;
  if (salary > 0 && freeCashflowBeforeExtra >= 1200) {
    const safeMonthlyBudget = freeCashflowBeforeExtra * 0.32;
    rawSafePct = Math.floor((safeMonthlyBudget / salary) * 100);
    rawSafePct = Math.max(1, Math.min(GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT, rawSafePct));
  }

  const taxWithExtra = estimateGpfTaxImpact(salary, 0.03, rawSafePct);

  const extraGrossMonthlyTHB = taxWithExtra.monthlyExtraGrossSaving;
  const extraAnnualTaxSavedTHB = taxWithExtra.extraAnnualTaxSaved;
  const incrementalMonthlyTaxSavedTHB = taxWithExtra.extraMonthlyTaxSaved;
  const extraNetMonthlyCostTHB = taxWithExtra.monthlyExtraNetCost;
  const dailyNetCostTHB = taxWithExtra.dailyExtraNetCost;
  const remainingSafetyBufferTHB = Math.max(0, freeCashflowBeforeExtra - extraNetMonthlyCostTHB);

  // Effective annualized benefit of GPF extra savings:
  // If in 0% tax-exempt bracket, effective return equals exact portfolio compounding return (zero fake tax boost!).
  const effectiveTaxRebateFraction =
    extraGrossMonthlyTHB > 0
      ? Math.min(0.35, (extraAnnualTaxSavedTHB / 12) / extraGrossMonthlyTHB)
      : taxWithExtra.marginalTaxRatePct / 100;

  const taxBoostMultiplier =
    taxWithExtra.isTaxExemptBracket || effectiveTaxRebateFraction <= 0
      ? 1
      : 1 / Math.max(0.65, 1 - effectiveTaxRebateFraction);

  const effectiveAnnualDecimal =
    Math.pow(Math.pow(1 + planReturnRate, horizonYears) * taxBoostMultiplier, 1 / horizonYears) - 1;
  const gpfEffectiveAnnualPct = Number((effectiveAnnualDecimal * 100).toFixed(2));

  const months10Yr = 120;
  const coopMonthlyRate = coopAnnualRatePct / 100 / 12;
  const gpfMonthlyRate = planReturnRate / 12;

  const futureValueSeries = (monthlyPmt: number, rMonth: number, nMonths: number) => {
    if (rMonth <= 0) return monthlyPmt * nMonths;
    return monthlyPmt * ((Math.pow(1 + rMonth, nMonths) - 1) / rMonth);
  };

  const coopTotal10Yr = futureValueSeries(1000, coopMonthlyRate, months10Yr);
  const coop10YrBenefitPer1000 = Math.max(0, Math.round(coopTotal10Yr - 120000));

  const grossInvestedFrom1000Net = 1000 * taxBoostMultiplier;
  const gpfTotal10Yr = futureValueSeries(grossInvestedFrom1000Net, gpfMonthlyRate, months10Yr);
  const gpf10YrBenefitPer1000 = Math.max(0, Math.round(gpfTotal10Yr - 120000));

  const taxClauseTh = taxWithExtra.isTaxExemptBracket
    ? 'เงินได้สุทธิอยู่ในเกณฑ์ยกเว้นภาษี (ไม่เกิน 150,000 บาท/ปี)'
    : `สิทธิลดหย่อนภาษี ภ.ง.ด.91 ฐาน ${taxWithExtra.marginalTaxRatePct}% (ประหยัด ${formatTHB(
        extraAnnualTaxSavedTHB
      )} บ./ปี)`;

  let winner: CashflowSolverResult['winner'] = 'gpf';
  let verdictTitleTh = '';
  let verdictDetailTh = '';

  if (coopAnnualRatePct <= 0) {
    winner = 'gpf';
    verdictTitleTh = 'เดินหน้าออมเพิ่ม กบข. ได้เต็มศักยภาพ';
    verdictDetailTh = `ไม่มีภาระดอกเบี้ยสหกรณ์ เงินออมเพิ่มได้รับผลตอบแทนทบต้นเฉลี่ย ${gpfEffectiveAnnualPct.toFixed(
      1
    )}% ต่อปี (${taxClauseTh}) ควบคู่เงินสมทบรัฐพื้นฐาน ${formatTHB(govBaseMonthlyMatchTHB)} บาท/เดือน`;
  } else if (coopAnnualRatePct > gpfEffectiveAnnualPct + 0.6) {
    winner = 'coop';
    verdictTitleTh = 'อัตราดอกเบี้ยหนี้สหกรณ์สูงกว่า แนะนำมุ่งตัดต้นหนี้สหกรณ์ก่อน';
    verdictDetailTh = `ดอกเบี้ยเงินกู้สหกรณ์ ${coopAnnualRatePct.toFixed(
      1
    )}% ต่อปีสูงกว่าผลตอบแทนสุทธิรวมของเงินออมเพิ่ม (${gpfEffectiveAnnualPct.toFixed(
      1
    )}% • ${taxClauseTh}) แนะนำคงสะสม กบข. พื้นฐาน 3% เพื่อรับเงินสมทบรัฐ และนำสภาพคล่องส่วนเกินไปโปะหนี้สหกรณ์ก่อน`;
  } else if (Math.abs(coopAnnualRatePct - gpfEffectiveAnnualPct) <= 0.6) {
    winner = 'split';
    verdictTitleTh = 'ความคุ้มค่าใกล้เคียงกัน แนะนำจัดสรรสัดส่วน 50 : 50';
    verdictDetailTh = `ผลตอบแทนสุทธิของ กบข. (${gpfEffectiveAnnualPct.toFixed(
      1
    )}%) ใกล้เคียงกับดอกเบี้ยสหกรณ์ (${coopAnnualRatePct.toFixed(
      1
    )}%) แนะนำแบ่งเงินส่วนเกินครึ่งหนึ่งออมเพิ่ม กบข. และอีกครึ่งหนึ่งชำระคืนต้นเงินกู้สหกรณ์ควบคู่กัน`;
  } else {
    winner = 'gpf';
    verdictTitleTh = 'ออมเพิ่ม กบข. ให้ผลประโยชน์สุทธิสูงกว่าดอกเบี้ยสหกรณ์';
    verdictDetailTh = `เมื่อคำนวณรวม ${taxClauseTh} และผลตอบแทนทบต้นระยะยาว กบข. ให้ผลคุ้มค่าเทียบเท่า ${gpfEffectiveAnnualPct.toFixed(
      1
    )}% ต่อปี เหนือกว่าดอกเบี้ยสหกรณ์ ${coopAnnualRatePct.toFixed(1)}% ต่อปี`;
  }

  return {
    takeHomeAtBase3Pct,
    freeCashflowBeforeExtra,
    recommendedExtraPct: rawSafePct,
    extraGrossMonthlyTHB,
    govBaseMonthlyMatchTHB,
    extraAnnualTaxSavedTHB,
    incrementalMonthlyTaxSavedTHB,
    extraNetMonthlyCostTHB,
    dailyNetCostTHB,
    remainingSafetyBufferTHB,
    marginalTaxRatePct: taxWithExtra.marginalTaxRatePct,
    isTaxExemptBracket: taxWithExtra.isTaxExemptBracket,
    coopAnnualRatePct,
    gpfEffectiveAnnualPct,
    coop10YrBenefitPer1000,
    gpf10YrBenefitPer1000,
    winner,
    verdictTitleTh,
    verdictDetailTh,
  };
}

export function formatTHB(amount: number): string {
  return new Intl.NumberFormat('th-TH', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatCompactTHB(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(2)} ล้านบาท`;
  }
  return `${formatTHB(amount)} บาท`;
}
