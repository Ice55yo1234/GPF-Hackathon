import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GPF_RULES_CONFIG,
  INITIAL_PERSONAL_PLAN,
} from '../src/data/gpfConstants.ts';
import { LocalEncryptedRepository } from '../src/services/storageRepository.ts';
import {
  deleteUserAccountPermanently,
  exportUserPdpaJson,
  hashPasswordSha256,
  loginUserAccount,
  registerUserAccount,
} from '../src/services/authService.ts';
import {
  buildRecommendedInput,
  compareInvestmentPlans,
  estimateCivilServantPension,
  estimateGpfTaxImpact,
  simulateRetirement,
  solveCashflowAndDebtComparison,
} from '../src/utils/gpfCalculator.ts';
import type { FinancialInput } from '../src/types/lifeshift.ts';

const sampleFinancialInput: FinancialInput = {
  currentAge: 35,
  retirementAge: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_AGE,
  currentSalary: 35000,
  salaryGrowthRate: GPF_RULES_CONFIG.DEFAULT_SALARY_GROWTH_RATE,
  inflationRate: GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE,
  yearsOfService: 10,
  currentSavings: 280000,
  basicMemberRate: GPF_RULES_CONFIG.BASIC_MEMBER_RATE,
  extraSavingsPct: 3,
  govMatchRate: GPF_RULES_CONFIG.GOV_MATCH_RATE,
  includeCompensation2Pct: true,
  annualReturnRate: 0.05,
  crisisShockFactor: 0.45,
  crisisStressTest: false,
  salaryRaiseAutoSaveRatio: 0,
  retirementYears: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_YEARS,
  postRetirementReturnRate: GPF_RULES_CONFIG.DEFAULT_POST_RETIREMENT_RETURN,
  monthlyGoal: 35000,
  includeGovPensionEstimate: true,
};

describe('LIFE//SHIFT Enterprise Financial, P.N.D. 91 Tax, CGD Pension & PDPA Auth Suite', () => {
  it('computes safe-to-save ceiling, net daily cost after tax, and coop debt comparison without fake low-income tax boost', () => {
    const gpfWins = solveCashflowAndDebtComparison({
      salary: 51160,
      monthlyExpense: 28000,
      coopDebtRatePct: 4.5,
      planAnnualReturnRate: 0.05,
      yearsToRetire: 14,
    });
    assert.ok(gpfWins.recommendedExtraPct >= 1 && gpfWins.recommendedExtraPct <= 27);
    assert.ok(gpfWins.dailyNetCostTHB > 0);
    assert.ok(gpfWins.govBaseMonthlyMatchTHB > 0);
    assert.equal(gpfWins.winner, 'gpf');

    const highDebt = solveCashflowAndDebtComparison({
      salary: 28000,
      monthlyExpense: 16500,
      coopDebtRatePct: 9.5,
      planAnnualReturnRate: 0.032,
      yearsToRetire: 25,
    });
    assert.equal(highDebt.winner, 'coop');

    // Low salary where net taxable income <= 150,000 THB must have ZERO tax savings and no artificial return boost
    const taxExemptSolver = solveCashflowAndDebtComparison({
      salary: 20000,
      monthlyExpense: 12000,
      coopDebtRatePct: 6.0,
      planAnnualReturnRate: 0.05,
      yearsToRetire: 20,
    });
    assert.equal(taxExemptSolver.isTaxExemptBracket, true);
    assert.equal(taxExemptSolver.extraAnnualTaxSavedTHB, 0);
    assert.equal(taxExemptSolver.marginalTaxRatePct, 0);
    assert.equal(taxExemptSolver.gpfEffectiveAnnualPct, 5);
  });

  it('computes authentic P.N.D. 91 progressive tax brackets, zero tax under 150k, and 500k GPF deduction cap', () => {
    // 20,000 THB/mo -> 240,000/yr - 100,000 exp - 60,000 personal - 7,200 GPF 3% = 72,800 (<= 150,000 exempt)
    const exemptTax = estimateGpfTaxImpact(20000, 0.03, 5);
    assert.equal(exemptTax.taxableIncomeBeforeExtra, 72800);
    assert.equal(exemptTax.isTaxExemptBracket, true);
    assert.equal(exemptTax.marginalTaxRatePct, 0);
    assert.equal(exemptTax.extraAnnualTaxSaved, 0);
    assert.equal(exemptTax.dailyExtraNetCost, Math.round((20000 * 0.05) / 30));

    // 45,000 THB/mo -> 540,000/yr - 100,000 exp - 60,000 personal - 16,200 GPF 3% = 363,800 (10% bracket)
    // Extra 7% = 37,800/yr -> taxable drops to 326,000 -> saves 3,780 THB/yr (315 THB/mo)
    const midTaxZeroExtra = estimateGpfTaxImpact(45000, 0.03, 0);
    const midTaxWithExtra = estimateGpfTaxImpact(45000, 0.03, 7);
    assert.equal(midTaxWithExtra.taxableIncomeBeforeExtra, 363800);
    assert.equal(midTaxWithExtra.marginalTaxRatePct, 10);
    assert.equal(midTaxZeroExtra.extraAnnualTaxSaved, 0);
    assert.equal(midTaxWithExtra.extraAnnualTaxSaved, 3780);
    assert.equal(midTaxWithExtra.extraMonthlyTaxSaved, 315);
    assert.equal(midTaxWithExtra.dailyExtraNetCost, Math.round((3150 - 315) / 30));

    // High earner: 200,000 THB/mo (2,400,000/yr) with 3% + 27% = 30% (720,000/yr) -> capped at 500,000 THB total GPF deduction
    const cappedHighEarner = estimateGpfTaxImpact(200000, 0.03, 27);
    assert.equal(
      cappedHighEarner.mandatoryGpfAnnual + cappedHighEarner.extraGpfDeductibleAnnual,
      GPF_RULES_CONFIG.GPF_TAX_DEDUCTION_CAP_THB
    );
  });

  it('stacks Comptroller General Department (กรมบัญชีกลาง) pension with GPF monthly annuity and caps pension at 70%', () => {
    const withPension = simulateRetirement({ ...sampleFinancialInput, includeGovPensionEstimate: true });
    const gpfOnly = simulateRetirement({ ...sampleFinancialInput, includeGovPensionEstimate: false });

    assert.equal(withPension.currentServiceYears, 10);
    assert.equal(withPension.projectedServiceYears, 35);
    assert.equal(withPension.pensionRatioPct, 70);
    assert.equal(withPension.isPensionCappedAt70, false);
    assert.ok(withPension.estimatedGovPensionTodayValue > 0);
    assert.equal(gpfOnly.estimatedGovPensionTodayValue, 0);
    assert.ok(
      withPension.totalProjectedMonthlyTodayValue > gpfOnly.totalProjectedMonthlyTodayValue
    );

    // 42 service years -> 42/50 = 84% -> strictly capped at 70% (35,000 on 50,000 avg60)
    assert.equal(estimateCivilServantPension(50000, 42), 35000);
    assert.equal(estimateCivilServantPension(50000, 25), 25000);

    const cappedSim = simulateRetirement({ ...sampleFinancialInput, yearsOfService: 18 });
    assert.equal(cappedSim.projectedServiceYears, 43);
    assert.equal(cappedSim.pensionRatioPct, 70);
    assert.equal(cappedSim.isPensionCappedAt70, true);
  });

  it('compares all 4 GPF plans under normal and -20% market crisis stress test', () => {
    const matrix = compareInvestmentPlans(sampleFinancialInput);
    assert.equal(matrix.length, 4);
    assert.ok(matrix[0].crisisDipPercent < matrix[3].crisisDipPercent);

    const rec = simulateRetirement(buildRecommendedInput(sampleFinancialInput));
    assert.ok(rec.totalProjectedFund >= simulateRetirement(sampleFinancialInput).totalProjectedFund);
  });

  it('enforces mandatory PDPA consent, hashes passwords with SHA-256, encrypts plans, exports JSON, and deletes accounts', async () => {
    const repo = new LocalEncryptedRepository();

    const rejected = await registerUserAccount(
      {
        fullName: 'กิตติพงศ์ รักดี',
        email: 'kittipong@agency.go.th',
        password: 'MyStrongPassword123',
        pdpaConsent: false,
        initialPlan: { ...INITIAL_PERSONAL_PLAN, salary: 42000, yearsOfService: 12, extraSavingPct: 5 },
      },
      repo
    );
    assert.equal(rejected.ok, false);

    const registered = await registerUserAccount(
      {
        fullName: 'กิตติพงศ์ รักดี',
        email: 'kittipong@agency.go.th',
        password: 'MyStrongPassword123',
        pdpaConsent: true,
        initialPlan: { ...INITIAL_PERSONAL_PLAN, salary: 42000, yearsOfService: 12, extraSavingPct: 5 },
      },
      repo
    );
    assert.equal(registered.ok, true);
    assert.ok(registered.session?.userId);

    const rawAccount = await repo.findAccountByEmail('kittipong@agency.go.th');
    assert.ok(rawAccount);
    assert.notEqual(rawAccount.passwordHashHex, 'MyStrongPassword123');
    assert.equal(
      rawAccount.passwordHashHex,
      await hashPasswordSha256('MyStrongPassword123', rawAccount.passwordSaltHex)
    );

    const badLogin = await loginUserAccount(
      { email: 'kittipong@agency.go.th', password: 'WrongPassword' },
      repo
    );
    assert.equal(badLogin.ok, false);

    const goodLogin = await loginUserAccount(
      { email: 'kittipong@agency.go.th', password: 'MyStrongPassword123' },
      repo
    );
    assert.equal(goodLogin.ok, true);
    assert.equal(goodLogin.plan?.salary, 42000);
    assert.equal(goodLogin.plan?.yearsOfService, 12);
    assert.equal(goodLogin.plan?.extraSavingPct, 5);

    const bundle = await exportUserPdpaJson(registered.session!.userId, repo);
    assert.ok(bundle);
    assert.equal(bundle.account.email, 'kittipong@agency.go.th');
    assert.equal(bundle.personalFinancialPlan.salary, 42000);
    assert.equal(bundle.personalFinancialPlan.yearsOfService, 12);
    assert.equal(bundle.prohibitedFieldsCollected.length, 0);

    await deleteUserAccountPermanently(registered.session!.userId, repo);
    assert.equal(await repo.findAccountByEmail('kittipong@agency.go.th'), null);
    assert.equal(await repo.getPlan(registered.session!.userId), null);
  });
});
