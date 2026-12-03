import {
  GPF_RULES_CONFIG,
  INVESTMENT_PLANS,
  LIQUIDITY_THRESHOLDS,
  PENSION_RULES,
  SCENARIO_DEFINITIONS,
  THAI_PIT_BRACKETS,
  getPlanById,
} from '../data/gpfConstants.ts';
import type {
  ActionStep,
  CashflowSolverResult,
  FinancialInput,
  InvestmentPlanId,
  LiquidityYearPoint,
  MilestoneAnalysis,
  PlanComparisonItem,
  ScenarioResult,
  SimulationResult,
  TaxImpactSummary,
  YearlyProjectionPoint,
} from '../types/lifeshift';

/**
 * Standalone, UI-independent GPF + Pension Financial Engine.
 * Shared by the LIFE//SHIFT web studio and the upcoming LIFE//SHIFT Pocket mobile app.
 * Covers GPF rules (3% member + 3% gov + 2% compensation + 0–27% extra savings),
 * civil servant pension, inflation adjustment, Thai PIT tax impact, salary-raise nudge,
 * crisis stress test, life milestone liquidity analysis, and 3-scenario decision matrix.
 */

export function calculateAgeFromDob(dobIso: string, referenceDate: Date = new Date()): number {
  const parsed = new Date(dobIso);
  if (Number.isNaN(parsed.getTime())) return 38;
  let age = referenceDate.getFullYear() - parsed.getFullYear();
  const monthDiff = referenceDate.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return Math.max(18, Math.min(75, age));
}

export function calculateThaiIncomeTax(netTaxableIncome: number): number {
  if (netTaxableIncome <= 0) return 0;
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

export function getMarginalTaxRate(netTaxableIncome: number): number {
  if (netTaxableIncome <= 0) return 0;
  for (const bracket of THAI_PIT_BRACKETS) {
    if (netTaxableIncome <= bracket.upTo) {
      return bracket.rate;
    }
  }
  return 0.35;
}

/**
 * Estimates annual and monthly Thai PIT savings from GPF member contribution (3% + extra%).
 */
export function estimateGpfTaxImpact(
  monthlySalary: number,
  basicMemberRate: number,
  extraSavingsPct: number
): TaxImpactSummary {
  const annualGrossIncome = Math.max(0, monthlySalary * 12);
  const effectiveMemberRate = Math.min(0.3, basicMemberRate + Math.max(0, extraSavingsPct) / 100);
  const grossMonthlyContribution = monthlySalary * effectiveMemberRate;
  const annualContribution = grossMonthlyContribution * 12;

  const deductibleContribution = Math.min(
    annualContribution,
    GPF_RULES_CONFIG.GPF_TAX_DEDUCTION_CAP_THB
  );

  const taxableBefore = Math.max(
    0,
    annualGrossIncome - GPF_RULES_CONFIG.STANDARD_PERSONAL_DEDUCTIONS_THB
  );
  const taxableAfter = Math.max(0, taxableBefore - deductibleContribution);

  const taxBefore = calculateThaiIncomeTax(taxableBefore);
  const taxAfter = calculateThaiIncomeTax(taxableAfter);
  const estimatedAnnualTaxSaved = Math.max(0, Math.round(taxBefore - taxAfter));
  const estimatedMonthlyTaxSaved = Math.round(estimatedAnnualTaxSaved / 12);
  const marginalTaxRatePct = Math.round(getMarginalTaxRate(taxableBefore) * 100);
  const netMonthlyOutOfPocket = Math.max(
    0,
    Math.round(grossMonthlyContribution - estimatedMonthlyTaxSaved)
  );

  return {
    annualTaxableIncomeEstimate: Math.round(taxableBefore),
    annualDeductibleGpfContribution: Math.round(deductibleContribution),
    marginalTaxRatePct,
    estimatedAnnualTaxSaved,
    estimatedMonthlyTaxSaved,
    grossMonthlyContribution: Math.round(grossMonthlyContribution),
    netMonthlyOutOfPocket,
  };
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
 * Estimates Thai civil servant pension for GPF members (กรมบัญชีกลาง):
 * (Avg last 60 months salary * total service years) / 50, capped at 70% of avg salary.
 */
export function estimateCivilServantPension(
  avgLast60Salary: number,
  totalServiceYears: number
): number {
  if (avgLast60Salary <= 0 || totalServiceYears <= 0) return 0;
  const rawPension = (avgLast60Salary * totalServiceYears) / PENSION_RULES.DIVISOR;
  const cap = avgLast60Salary * PENSION_RULES.MAX_RATIO;
  return Math.min(rawPension, cap);
}

export function getPensionRatio(totalServiceYears: number): number {
  return Math.min(PENSION_RULES.MAX_RATIO, Math.max(0, totalServiceYears) / PENSION_RULES.DIVISOR);
}

/**
 * Monthly take-home pay after GPF member contribution and estimated Thai PIT withholding.
 */
export function estimateMonthlyTakeHome(monthlySalary: number, memberRate: number): number {
  const contribution = monthlySalary * memberRate;
  const taxable = Math.max(
    0,
    monthlySalary * 12 -
      GPF_RULES_CONFIG.STANDARD_PERSONAL_DEDUCTIONS_THB -
      Math.min(contribution * 12, GPF_RULES_CONFIG.GPF_TAX_DEDUCTION_CAP_THB)
  );
  const monthlyTax = calculateThaiIncomeTax(taxable) / 12;
  return Math.max(0, monthlySalary - contribution - monthlyTax);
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
  const salaryHistory: number[] = [currentSalary];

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
    salaryHistory.push(currentSalary);

    const age = input.currentAge + y - 1; // contributions made during this age year
    const milestoneBoost = (input.milestones ?? [])
      .filter((m) => m.extraSavingsBoostPct > 0 && age >= m.startAge)
      .reduce((sum, m) => sum + m.extraSavingsBoostPct, 0);
    const isPaused = (input.pauseExtraAgeRanges ?? []).some(
      ([fromAge, toAge]) => age >= fromAge && age < toAge
    );
    const effectiveExtraPct = isPaused
      ? 0
      : Math.min(GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT, extraPctCurrentYear + milestoneBoost);

    const effectiveMemberRate = Math.min(0.3, basicRate + effectiveExtraPct / 100);
    const monthlyMemberContrib = currentSalary * effectiveMemberRate;
    const monthlyGovContrib = currentSalary * totalGovRate;

    for (let m = 0; m < 12; m++) {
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

  const last5 = salaryHistory.slice(-5);
  const avgLast60Salary = last5.reduce((sum, v) => sum + v, 0) / Math.max(1, last5.length);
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

  let low = 0;
  let high = maxAllowedExtra;

  const maxTest = runCoreProjection(input, GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT);
  const maxPension = input.includeGovPensionEstimate
    ? estimateCivilServantPension(maxTest.avgLast60Salary, input.yearsOfService + yearsToRetire)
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
      ? estimateCivilServantPension(proj.avgLast60Salary, input.yearsOfService + yearsToRetire)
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

function buildPersonalizedActionPlan(
  input: FinancialInput,
  result: Omit<SimulationResult, 'actionSteps'>
): ActionStep[] {
  const steps: ActionStep[] = [];
  const totalContribPct = input.basicMemberRate * 100 + input.extraSavingsPct;

  if (result.monthlyGap > 0) {
    steps.push({
      stepNumber: 1,
      titleTh:
        result.requiredExtraSavingsPct > 0
          ? `ปรับออมเพิ่ม กบข. อีก +${result.requiredExtraSavingsPct.toFixed(1)}% (ประมาณ ${formatTHB(
              result.requiredExtraMonthlyTHB
            )} บาทต่อเดือน)`
          : 'ออมเพิ่มเต็มเพดาน กบข. 30% และเสริมด้วยเงินสำรองส่วนตัว',
      descriptionTh:
        result.requiredExtraSavingsPct > 0
          ? `ปัจจุบันคุณออมรวม ${totalContribPct.toFixed(
              0
            )}% ของเงินเดือน การขยับออมเพิ่มอีก ${result.requiredExtraSavingsPct.toFixed(
              1
            )}% ช่วยประหยัดภาษีได้ทันทีและปิดช่องว่างรายได้ ${formatTHB(
              result.monthlyGap
            )} บาทต่อเดือนตามอำนาจซื้อวันนี้`
          : `ยังพบช่องว่าง ${formatTHB(
              result.monthlyGap
            )} บาทต่อเดือน แนะนำออมเพิ่ม กบข. เต็มเพดาน 30% ควบคู่การวางแผนกองทุนลดหย่อนภาษีเพิ่มเติม`,
      impactTh: `ยกระดับรายได้หลังเกษียณเทียบอำนาจซื้อวันนี้สู่เป้าหมาย ${formatTHB(
        input.monthlyGoal
      )} บาทต่อเดือน`,
      priority: 'high',
    });
  } else {
    steps.push({
      stepNumber: 1,
      titleTh: 'รักษาวินัยการออมระดับปัจจุบันอย่างต่อเนื่อง',
      descriptionTh: `แผนปัจจุบันสร้างอำนาจซื้อหลังเกษียณได้ราว ${formatTHB(
        result.totalProjectedMonthlyTodayValue
      )} บาทต่อเดือน ซึ่งสูงกว่าเป้าหมาย ${formatTHB(
        input.monthlyGoal
      )} บาทต่อเดือน อยู่ ${formatTHB(result.monthlySurplus)} บาทต่อเดือน`,
      impactTh: `ความพร้อมเกษียณอยู่ที่ ${Math.round(result.fundingRatioPercent)}% ของเป้าหมาย`,
      priority: 'info',
    });
  }

  if (input.salaryRaiseAutoSaveRatio === 0) {
    steps.push({
      stepNumber: 2,
      titleTh: 'เปิดใช้ระบบออมอัตโนมัติจากรอบเงินเดือนขึ้น เดือนเมษายนและตุลาคม',
      descriptionTh:
        'แบ่งเงินส่วนที่เพิ่มขึ้น 20%–30% ในทุกครั้งที่เลื่อนเงินเดือนมาเติมเป็นออมเพิ่ม กบข. วิธีนี้ช่วยให้เงินรับจริงในมือไม่ลดลงแต่เงินก้อนตอนอายุ 60 ปีเติบโตเร็วขึ้น',
      impactTh: 'เพิ่มเงินสะสมระยะยาวโดยไม่กระทบค่าใช้จ่ายในชีวิตประจำวัน',
      priority: 'medium',
    });
  } else {
    steps.push({
      stepNumber: 2,
      titleTh: `จัดสรร ${(input.salaryRaiseAutoSaveRatio * 100).toFixed(
        0
      )}% ของเงินเดือนที่ขึ้นเข้าออมเพิ่มอย่างต่อเนื่อง`,
      descriptionTh:
        'กลยุทธ์นี้ช่วยเร่งเงินต้นในบัญชี กบข. ตามฐานเงินเดือนที่เติบโตทุกปีโดยไม่รู้สึกตึงมือ',
      impactTh: 'เสริมพลังเงินต้นสะสมตลอดอายุราชการ',
      priority: 'info',
    });
  }

  if (result.yearsToRetire >= 10 && input.annualReturnRate < 0.045) {
    steps.push({
      stepNumber: 3,
      titleTh: 'เปรียบเทียบแผนการลงทุนระยะยาว เช่น แผนสมดุลตามอายุหรือแผนหุ้นทุน',
      descriptionTh: `คุณยังมีเวลาออมอีก ${result.yearsToRetire} ปี แผนสมดุลตามอายุช่วยสร้างโอกาสชนะเงินเฟ้อระยะยาวและทยอยลดความเสี่ยงอัตโนมัติเมื่อใกล้เกษียณ`,
      impactTh: 'ใช้ระยะเวลาที่เหลือสร้างพลังผลตอบแทนทบต้นอย่างเหมาะสมกับช่วงวัย',
      priority: 'medium',
    });
  } else {
    steps.push({
      stepNumber: 3,
      titleTh: 'ทดสอบความทนทานต่อวิกฤตตลาดลดลง 20% ก่อนเกษียณ 3–5 ปี',
      descriptionTh: `ตรวจสอบในห้องจำลองว่าหากตลาดผันผวนแรงก่อนอายุ ${input.retirementAge} ปี เงินก้อน กบข. ของคุณยังปลอดภัยเพียงพอหรือไม่`,
      impactTh: 'ปกป้องเงินก้อนที่สะสมมาทั้งชีวิตในช่วงโค้งสุดท้ายก่อนเกษียณ',
      priority: result.yearsToRetire < 8 ? 'high' : 'info',
    });
  }

  return steps;
}

export function simulateRetirement(input: FinancialInput): SimulationResult {
  const yearsToRetire = Math.max(0, Math.round(input.retirementAge - input.currentAge));
  const projectedServiceYears = Math.max(0, input.yearsOfService + yearsToRetire);
  const inflationRate = input.inflationRate ?? GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE;
  const inflationFactor = Math.pow(1 + inflationRate, yearsToRetire);

  const core = runCoreProjection(input);

  const monthlyDrawdownNominal = calculateMonthlyDrawdownFromLumpSum(
    core.totalFund,
    input.retirementYears,
    input.postRetirementReturnRate
  );

  const estimatedGovPensionNominal = input.includeGovPensionEstimate
    ? estimateCivilServantPension(core.avgLast60Salary, projectedServiceYears)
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
      ? Math.min(200, (totalProjectedMonthlyTodayValue / input.monthlyGoal) * 100)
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

  const pensionRatioPct = Math.round(getPensionRatio(projectedServiceYears) * 100);
  const pensionShareOfIncomePct =
    totalProjectedMonthlyNominal > 0
      ? Math.round((estimatedGovPensionNominal / totalProjectedMonthlyNominal) * 100)
      : 0;

  const partialResult: Omit<SimulationResult, 'actionSteps'> = {
    yearsToRetire,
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
    pensionRatioPct,
    pensionShareOfIncomePct,
    status,
  };

  return {
    ...partialResult,
    actionSteps: buildPersonalizedActionPlan(input, partialResult),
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

/**
 * Finds which investment plan matches the input's assumed return (for labelling baseline scenarios).
 */
export function resolvePlanIdFromInput(input: FinancialInput, fallback: InvestmentPlanId): InvestmentPlanId {
  const match = INVESTMENT_PLANS.find((p) => Math.abs(p.annualReturnRate - input.annualReturnRate) < 0.0005);
  return match?.id ?? fallback;
}

/**
 * 3-scenario decision matrix: Baseline vs Smart Step-Up vs Optimal Growth (Life Path ESG).
 */
export function buildScenarioResults(
  input: FinancialInput,
  baselinePlanId: InvestmentPlanId
): ScenarioResult[] {
  const raw = SCENARIO_DEFINITIONS.map((definition) => {
    const planId: InvestmentPlanId = definition.planOverride ?? baselinePlanId;
    const plan = getPlanById(planId);
    const scenarioInput: FinancialInput =
      definition.id === 'baseline'
        ? input
        : {
            ...input,
            extraSavingsPct: Math.min(
              GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT,
              input.extraSavingsPct + definition.extraPctDelta
            ),
            salaryRaiseAutoSaveRatio: Math.max(
              input.salaryRaiseAutoSaveRatio,
              definition.raiseNudgeRatio
            ),
            annualReturnRate: definition.planOverride ? plan.annualReturnRate : input.annualReturnRate,
            crisisShockFactor: definition.planOverride
              ? plan.crisisShockFactor
              : input.crisisShockFactor,
          };

    const result = simulateRetirement({ ...scenarioInput, crisisStressTest: false });
    const stressed = simulateRetirement({ ...scenarioInput, crisisStressTest: true });
    const totalMemberPct = scenarioInput.basicMemberRate * 100 + scenarioInput.extraSavingsPct;
    const crisisDipPercent =
      result.totalProjectedFund > 0
        ? ((result.totalProjectedFund - stressed.totalProjectedFund) / result.totalProjectedFund) * 100
        : 0;

    return {
      definition,
      input: scenarioInput,
      result,
      planId,
      planNameTh: plan.nameTh,
      isEsg: Boolean(plan.isEsgSustainable),
      totalMemberPct,
      monthlyContributionNow: Math.round((scenarioInput.currentSalary * totalMemberPct) / 100),
      netMonthlyCostNow: result.taxImpact.netMonthlyOutOfPocket,
      crisisDipPercent: Number(crisisDipPercent.toFixed(1)),
    };
  });

  const baseline = raw[0].result;
  return raw.map((item) => ({
    ...item,
    fundDeltaVsBaseline: item.result.totalProjectedFund - baseline.totalProjectedFund,
    monthlyTodayDeltaVsBaseline:
      item.result.totalProjectedMonthlyTodayValue - baseline.totalProjectedMonthlyTodayValue,
  }));
}

/**
 * Life milestone liquidity analysis: shows when life events squeeze take-home pay,
 * the cost of pausing GPF extra savings during that window, and tailored advice.
 */
export function analyzeLifeMilestones(input: FinancialInput): MilestoneAnalysis {
  const all = input.milestones ?? [];
  const relevant = all.filter(
    (m) => m.endAge > input.currentAge && m.startAge < input.retirementAge
  );
  const burdenMilestones = relevant.filter((m) => m.monthlyBurden > 0);
  const memberRate = Math.min(0.3, input.basicMemberRate + input.extraSavingsPct / 100);

  const liquidityTimeline: LiquidityYearPoint[] = [];
  for (let age = input.currentAge; age < input.retirementAge; age++) {
    const salary = input.currentSalary * Math.pow(1 + input.salaryGrowthRate, age - input.currentAge);
    const takeHome = estimateMonthlyTakeHome(salary, memberRate);
    const burden = burdenMilestones
      .filter((m) => age >= m.startAge && age < m.endAge)
      .reduce((sum, m) => sum + m.monthlyBurden, 0);
    liquidityTimeline.push({
      age,
      takeHome: Math.round(takeHome),
      burden,
      burdenRatioPct: takeHome > 0 ? Number(((burden / takeHome) * 100).toFixed(1)) : 0,
    });
  }

  const peak = liquidityTimeline.reduce<LiquidityYearPoint | null>(
    (best, p) => (best === null || p.burdenRatioPct > best.burdenRatioPct ? p : best),
    null
  ) ?? { age: input.currentAge, takeHome: 0, burden: 0, burdenRatioPct: 0 };

  const stressAges = liquidityTimeline
    .filter((p) => p.burdenRatioPct >= LIQUIDITY_THRESHOLDS.TIGHT_RATIO * 100)
    .map((p) => p.age);
  const stressStartAge = stressAges.length > 0 ? stressAges[0] : null;
  const stressEndAge = stressAges.length > 0 ? stressAges[stressAges.length - 1] + 1 : null;

  const status: MilestoneAnalysis['status'] =
    burdenMilestones.length === 0 && relevant.length === 0
      ? 'none'
      : peak.burdenRatioPct >= LIQUIDITY_THRESHOLDS.STRESSED_RATIO * 100
      ? 'stressed'
      : peak.burdenRatioPct >= LIQUIDITY_THRESHOLDS.TIGHT_RATIO * 100
      ? 'tight'
      : 'comfortable';

  // Cost of pausing GPF extra savings during the squeeze window
  let pauseCostFund = 0;
  let pauseCostMonthlyToday = 0;
  let pauseCostIsHypothetical = false;
  if (stressStartAge !== null && stressEndAge !== null) {
    const basisInput: FinancialInput =
      input.extraSavingsPct > 0 ? input : { ...input, extraSavingsPct: 2 };
    pauseCostIsHypothetical = input.extraSavingsPct === 0;
    const kept = simulateRetirement(basisInput);
    const paused = simulateRetirement({
      ...basisInput,
      pauseExtraAgeRanges: [[stressStartAge, stressEndAge]],
    });
    pauseCostFund = Math.max(0, kept.totalProjectedFund - paused.totalProjectedFund);
    pauseCostMonthlyToday = Math.max(
      0,
      kept.totalProjectedMonthlyTodayValue - paused.totalProjectedMonthlyTodayValue
    );
  }

  // Positive effect of redirecting freed cash after becoming debt-free
  let debtFreeBoostFund = 0;
  const debtFree = relevant.find((m) => m.extraSavingsBoostPct > 0);
  if (debtFree) {
    const withBoost = simulateRetirement(input);
    const withoutBoost = simulateRetirement({
      ...input,
      milestones: all.filter((m) => m.id !== debtFree.id),
    });
    debtFreeBoostFund = Math.max(0, withBoost.totalProjectedFund - withoutBoost.totalProjectedFund);
  }

  const emergencyFundTarget =
    Math.ceil((peak.burden * LIQUIDITY_THRESHOLDS.EMERGENCY_FUND_MONTHS) / 1000) * 1000;

  const adviceTh: string[] = [];
  if (relevant.length === 0) {
    adviceTh.push(
      'ยังไม่ได้เลือกเหตุการณ์สำคัญในชีวิต ลองเปิดเหตุการณ์ด้านบนเพื่อดูว่าภาระแต่ละช่วงวัยกระทบสภาพคล่องรายเดือนอย่างไร'
    );
  } else {
    if (peak.burden > 0) {
      adviceTh.push(
        `ช่วงที่ตึงตัวที่สุดคืออายุ ${peak.age} ปี ภาระรายเดือนรวม ${formatTHB(peak.burden)} บาท คิดเป็น ${peak.burdenRatioPct.toFixed(
          0
        )}% ของเงินได้สุทธิหลังหัก กบข. และภาษี (${formatTHB(peak.takeHome)} บาท/เดือน)`
      );
    }
    if (stressStartAge !== null && emergencyFundTarget > 0) {
      adviceTh.push(
        `ควรเตรียมเงินสำรองฉุกเฉินแยกจาก กบข. อย่างน้อย ${formatTHB(
          emergencyFundTarget
        )} บาท (ภาระ ${LIQUIDITY_THRESHOLDS.EMERGENCY_FUND_MONTHS} เดือน) ให้ครบก่อนอายุ ${stressStartAge} ปี เพราะเงิน กบข. ไม่สามารถถอนออกมาใช้ระหว่างรับราชการได้`
      );
    }
    if (pauseCostFund > 0 && stressStartAge !== null && stressEndAge !== null) {
      adviceTh.push(
        pauseCostIsHypothetical
          ? `หากเริ่มออมเพิ่ม 2% แต่หยุดไปในช่วงอายุ ${stressStartAge}–${stressEndAge} ปี จะเสียโอกาสเงินก้อนราว ${formatTHB(
              pauseCostFund
            )} บาท จึงแนะนำให้เริ่มจากอัตราที่ทำได้ต่อเนื่องจริง แม้เพียง 1% ก็ดีกว่าหยุดกลางทาง`
          : `หากหยุดออมเพิ่มในช่วงอายุ ${stressStartAge}–${stressEndAge} ปี เงินก้อนตอนเกษียณจะหายไปราว ${formatTHB(
              pauseCostFund
            )} บาท (ประมาณ ${formatTHB(
              pauseCostMonthlyToday
            )} บาท/เดือนในค่าเงินวันนี้) แนะนำให้ลดอัตราลงชั่วคราวแทนการหยุดทั้งหมด`
      );
    }
    if (debtFreeBoostFund > 0 && debtFree) {
      adviceTh.push(
        `เมื่อปลอดภาระหนี้ที่อายุ ${debtFree.startAge} ปี การนำเงินที่ว่างมาออมเพิ่มอีก ${debtFree.extraSavingsBoostPct}% จะเพิ่มเงินก้อนได้อีกราว ${formatTHB(
          debtFreeBoostFund
        )} บาทในช่วงโค้งสุดท้ายก่อนเกษียณ`
      );
    }
    burdenMilestones
      .filter((m) => m.endAge > input.currentAge)
      .slice(0, 2)
      .forEach((m) => adviceTh.push(`${m.shortTh}: ${m.welfareTipTh}`));
    if (status === 'comfortable') {
      adviceTh.push('สภาพคล่องโดยรวมอยู่ในเกณฑ์ดี สามารถคงหรือเพิ่มอัตราออมเพิ่ม กบข. ได้โดยไม่กระทบค่าใช้จ่ายประจำ');
    }
  }

  return {
    relevantMilestones: relevant,
    liquidityTimeline,
    status,
    peakAge: peak.age,
    peakMonthlyBurden: peak.burden,
    peakTakeHome: peak.takeHome,
    peakBurdenRatioPct: peak.burdenRatioPct,
    stressStartAge,
    stressEndAge,
    emergencyFundTarget,
    pauseCostFund: Math.round(pauseCostFund),
    pauseCostMonthlyToday: Math.round(pauseCostMonthlyToday),
    pauseCostIsHypothetical,
    debtFreeBoostFund: Math.round(debtFreeBoostFund),
    adviceTh,
  };
}

/**
 * Real-Life Cashflow & Safe-to-Save Solver (Tab 1: เช็กความไหววันนี้)
 * Calculates a safe extra-saving % ceiling that leaves comfortable monthly breathing room,
 * computes exact daily net out-of-pocket cost AFTER Thai PIT tax rebate, and compares
 * paying down cooperative loan debt vs. GPF extra savings.
 */
export function solveCashflowAndDebtComparison(params: {
  salary: number;
  monthlyExpense: number;
  coopDebtRatePct: number; // e.g. 5.5 for 5.5%/yr
  planAnnualReturnRate: number; // e.g. 0.05 for 5.0%/yr
  yearsToRetire: number;
}): CashflowSolverResult {
  const salary = Math.max(0, params.salary);
  const monthlyExpense = Math.max(0, params.monthlyExpense);
  const coopAnnualRatePct = Math.max(0, Math.min(25, params.coopDebtRatePct));
  const planReturnRate = Math.max(0.01, params.planAnnualReturnRate);
  const horizonYears = Math.max(5, Math.min(35, params.yearsToRetire));

  const takeHomeAtBase3Pct = Math.round(estimateMonthlyTakeHome(salary, 0.03));
  const freeCashflowBeforeExtra = Math.max(0, takeHomeAtBase3Pct - monthlyExpense);

  // Allocate ~32% of free monthly cashflow to GPF extra savings so >=68% stays liquid in hand
  let rawSafePct = 0;
  if (salary > 0 && freeCashflowBeforeExtra >= 1200) {
    const safeMonthlyBudget = freeCashflowBeforeExtra * 0.32;
    rawSafePct = Math.floor((safeMonthlyBudget / salary) * 100);
    rawSafePct = Math.max(1, Math.min(GPF_RULES_CONFIG.MAX_EXTRA_SAVINGS_PCT, rawSafePct));
  }

  const taxBase = estimateGpfTaxImpact(salary, 0.03, 0);
  const taxWithExtra = estimateGpfTaxImpact(salary, 0.03, rawSafePct);

  const extraGrossMonthlyTHB = Math.round((salary * rawSafePct) / 100);
  const incrementalMonthlyTaxSavedTHB = Math.max(
    0,
    taxWithExtra.estimatedMonthlyTaxSaved - taxBase.estimatedMonthlyTaxSaved
  );
  const extraNetMonthlyCostTHB = Math.max(
    0,
    extraGrossMonthlyTHB - incrementalMonthlyTaxSavedTHB
  );
  const dailyNetCostTHB = Math.max(0, Math.round(extraNetMonthlyCostTHB / 30));
  const remainingSafetyBufferTHB = Math.max(0, freeCashflowBeforeExtra - extraNetMonthlyCostTHB);

  // Effective annualized wealth return on GPF extra savings factoring immediate PIT tax rebate + compounding
  const marginalRate = Math.min(0.35, taxBase.marginalTaxRatePct / 100);
  const taxBoostMultiplier = 1 / Math.max(0.65, 1 - marginalRate);
  const effectiveAnnualDecimal =
    Math.pow(Math.pow(1 + planReturnRate, horizonYears) * taxBoostMultiplier, 1 / horizonYears) - 1;
  const gpfEffectiveAnnualPct = Number((effectiveAnnualDecimal * 100).toFixed(2));

  // 10-year cumulative gain on 1,000 THB/month net out-of-pocket effort
  const months10Yr = 120;
  const coopMonthlyRate = coopAnnualRatePct / 100 / 12;
  const gpfMonthlyRate = planReturnRate / 12;

  const futureValueSeries = (monthlyPmt: number, rMonth: number, nMonths: number) => {
    if (rMonth <= 0) return monthlyPmt * nMonths;
    return monthlyPmt * ((Math.pow(1 + rMonth, nMonths) - 1) / rMonth);
  };

  // Paying 1,000 THB/mo down on cooperative debt saves interest compounded at coop rate
  const coopTotal10Yr = futureValueSeries(1000, coopMonthlyRate, months10Yr);
  const coop10YrBenefitPer1000 = Math.max(0, Math.round(coopTotal10Yr - 120000));

  // Putting 1,000 THB/mo net out-of-pocket into GPF invests 1,000 / (1 - marginalRate) gross into GPF!
  const grossInvestedFrom1000Net = 1000 * taxBoostMultiplier;
  const gpfTotal10Yr = futureValueSeries(grossInvestedFrom1000Net, gpfMonthlyRate, months10Yr);
  const gpf10YrBenefitPer1000 = Math.max(0, Math.round(gpfTotal10Yr - 120000));

  let winner: CashflowSolverResult['winner'] = 'gpf';
  let verdictTitleTh = '';
  let verdictDetailTh = '';

  if (coopAnnualRatePct <= 0) {
    winner = 'gpf';
    verdictTitleTh = 'เดินหน้าออมเพิ่ม กบข. ได้เต็มที่';
    verdictDetailTh = `คุณไม่มีภาระดอกเบี้ยสหกรณ์ เงินออมเพิ่มได้ทั้งสิทธิลดหย่อนภาษีฐาน ${taxBase.marginalTaxRatePct}% ทันทีและผลตอบแทนทบต้นประมาณ ${gpfEffectiveAnnualPct.toFixed(
      1
    )}% ต่อปี`;
  } else if (coopAnnualRatePct > gpfEffectiveAnnualPct + 0.6) {
    winner = 'coop';
    verdictTitleTh = 'ดอกเบี้ยหนี้สูงกว่า แนะนำเน้นโปะหนี้สหกรณ์เป็นหลัก';
    verdictDetailTh = `ดอกเบี้ยสหกรณ์ ${coopAnnualRatePct.toFixed(
      1
    )}% ต่อปีสูงกว่าผลตอบแทนสุทธิรวมภาษีของ กบข. (${gpfEffectiveAnnualPct.toFixed(
      1
    )}%) แนะนำคงสะสม กบข. พื้นฐานเพื่อรับเงินสมทบรัฐฟรี และนำเงินส่วนเกินไปตัดต้นสหกรณ์ก่อน`;
  } else if (Math.abs(coopAnnualRatePct - gpfEffectiveAnnualPct) <= 0.6) {
    winner = 'split';
    verdictTitleTh = 'ความคุ้มค่าใกล้เคียงกัน แนะนำสูตรแบ่งครึ่ง 50 : 50';
    verdictDetailTh = `ผลตอบแทนรวมภาษีของ กบข. (${gpfEffectiveAnnualPct.toFixed(
      1
    )}%) ใกล้เคียงกับดอกเบี้ยสหกรณ์ (${coopAnnualRatePct.toFixed(
      1
    )}%) แนะนำออมเพิ่ม กบข. เบาๆ เพื่อรับเครดิตภาษี แล้วนำเงินคืนภาษีไปโปะต้นสหกรณ์ทุกปี`;
  } else {
    winner = 'gpf';
    verdictTitleTh = 'ออมเพิ่ม กบข. ให้ผลคุ้มค่ารวมสูงกว่าดอกเบี้ยสหกรณ์';
    verdictDetailTh = `เมื่อรวมเครดิตลดหย่อนภาษีฐาน ${taxBase.marginalTaxRatePct}% กับผลทบต้นระยะยาว กบข. ให้ความคุ้มค่าเทียบเท่า ${gpfEffectiveAnnualPct.toFixed(
      1
    )}% ต่อปี ชนะดอกเบี้ยสหกรณ์ ${coopAnnualRatePct.toFixed(1)}% และสามารถนำเงินคืนภาษีประจำปีไปช่วยโปะหนี้เสริมได้`;
  }

  return {
    takeHomeAtBase3Pct,
    freeCashflowBeforeExtra,
    recommendedExtraPct: rawSafePct,
    extraGrossMonthlyTHB,
    incrementalMonthlyTaxSavedTHB,
    extraNetMonthlyCostTHB,
    dailyNetCostTHB,
    remainingSafetyBufferTHB,
    marginalTaxRatePct: taxBase.marginalTaxRatePct,
    coopAnnualRatePct,
    gpfEffectiveAnnualPct,
    coop10YrBenefitPer1000,
    gpf10YrBenefitPer1000,
    winner,
    verdictTitleTh,
    verdictDetailTh,
  };
}
