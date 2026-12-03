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

describe('LIFE//SHIFT Financial Engine & Encrypted Auth Suite', () => {
  it('computes safe-to-save ceiling, net daily cost after tax, and coop debt comparison', () => {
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
  });

  it('stacks Civil Servant Pension with GPF monthly annuity and caps pension at 70%', () => {
    const withPension = simulateRetirement({ ...sampleFinancialInput, includeGovPensionEstimate: true });
    const gpfOnly = simulateRetirement({ ...sampleFinancialInput, includeGovPensionEstimate: false });

    assert.ok(withPension.estimatedGovPensionTodayValue > 0);
    assert.equal(gpfOnly.estimatedGovPensionTodayValue, 0);
    assert.ok(
      withPension.totalProjectedMonthlyTodayValue > gpfOnly.totalProjectedMonthlyTodayValue
    );

    assert.equal(estimateCivilServantPension(50000, 42), 35000);
  });

  it('estimates Thai PIT tax savings and Crisis Stress Test across 4 GPF plans', () => {
    const lowContrib = estimateGpfTaxImpact(45000, 0.03, 0);
    const highContrib = estimateGpfTaxImpact(45000, 0.03, 7);
    assert.ok(highContrib.estimatedAnnualTaxSaved > lowContrib.estimatedAnnualTaxSaved);

    const matrix = compareInvestmentPlans(sampleFinancialInput);
    assert.equal(matrix.length, 4);
    assert.ok(matrix[0].crisisDipPercent < matrix[3].crisisDipPercent);

    const rec = simulateRetirement(buildRecommendedInput(sampleFinancialInput));
    assert.ok(rec.totalProjectedFund >= simulateRetirement(sampleFinancialInput).totalProjectedFund);
  });

  it('enforces mandatory PDPA consent, hashes passwords with SHA-256, encrypts plans, exports JSON, and deletes accounts', async () => {
    const repo = new LocalEncryptedRepository();

    // Reject registration without PDPA consent
    const rejected = await registerUserAccount(
      {
        fullName: 'กิตติพงศ์ รักดี',
        email: 'kittipong@agency.go.th',
        password: 'MyStrongPassword123',
        pdpaConsent: false,
        initialPlan: { ...INITIAL_PERSONAL_PLAN, salary: 42000, extraSavingPct: 5 },
      },
      repo
    );
    assert.equal(rejected.ok, false);

    // Register with PDPA consent
    const registered = await registerUserAccount(
      {
        fullName: 'กิตติพงศ์ รักดี',
        email: 'kittipong@agency.go.th',
        password: 'MyStrongPassword123',
        pdpaConsent: true,
        initialPlan: { ...INITIAL_PERSONAL_PLAN, salary: 42000, extraSavingPct: 5 },
      },
      repo
    );
    assert.equal(registered.ok, true);
    assert.ok(registered.session?.userId);

    // Verify stored account NEVER contains plaintext password
    const rawAccount = await repo.findAccountByEmail('kittipong@agency.go.th');
    assert.ok(rawAccount);
    assert.notEqual(rawAccount.passwordHashHex, 'MyStrongPassword123');
    assert.equal(
      rawAccount.passwordHashHex,
      await hashPasswordSha256('MyStrongPassword123', rawAccount.passwordSaltHex)
    );

    // Wrong password fails; right password succeeds and restores encrypted plan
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
    assert.equal(goodLogin.plan?.extraSavingPct, 5);

    // Export PDPA bundle
    const bundle = await exportUserPdpaJson(registered.session!.userId, repo);
    assert.ok(bundle);
    assert.equal(bundle.account.email, 'kittipong@agency.go.th');
    assert.equal(bundle.personalFinancialPlan.salary, 42000);
    assert.equal(bundle.prohibitedFieldsCollected.length, 0);

    // Permanent account deletion
    await deleteUserAccountPermanently(registered.session!.userId, repo);
    assert.equal(await repo.findAccountByEmail('kittipong@agency.go.th'), null);
    assert.equal(await repo.getPlan(registered.session!.userId), null);
  });
});
