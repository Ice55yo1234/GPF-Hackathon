import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ACTIVE_MILESTONES,
  GUEST_DEFAULT_INPUT,
  getMilestonesByIds,
} from '../src/data/gpfConstants.ts';
import {
  analyzeLifeMilestones,
  buildRecommendedInput,
  buildScenarioResults,
  calculateAgeFromDob,
  compareInvestmentPlans,
  estimateCivilServantPension,
  estimateGpfTaxImpact,
  simulateRetirement,
  solveCashflowAndDebtComparison,
} from '../src/utils/gpfCalculator.ts';
import type { FinancialInput } from '../src/types/lifeshift.ts';

const starterInput: FinancialInput = {
  ...GUEST_DEFAULT_INPUT,
  includeGovPensionEstimate: true,
  milestones: getMilestonesByIds(DEFAULT_ACTIVE_MILESTONES),
};

describe('LIFE//SHIFT Pure Financial Engine (gpfCalculator)', () => {
  it('computes safe-to-save ceiling, net daily cost after tax, and coop debt comparison', () => {
    // Near-equal rates -> recommends balanced 50:50 split
    const balanced = solveCashflowAndDebtComparison({
      salary: 37690,
      monthlyExpense: 22500,
      coopDebtRatePct: 5.2,
      planAnnualReturnRate: 0.05,
      yearsToRetire: 22,
    });

    assert.ok(balanced.recommendedExtraPct >= 1 && balanced.recommendedExtraPct <= 27);
    assert.ok(balanced.dailyNetCostTHB > 0);
    assert.ok(balanced.extraNetMonthlyCostTHB <= balanced.extraGrossMonthlyTHB);
    assert.ok(balanced.remainingSafetyBufferTHB > 0);
    assert.equal(balanced.winner, 'split');

    // Higher tax bracket + low coop rate -> GPF clearly wins
    const gpfWins = solveCashflowAndDebtComparison({
      salary: 51160,
      monthlyExpense: 28000,
      coopDebtRatePct: 4.5,
      planAnnualReturnRate: 0.05,
      yearsToRetire: 14,
    });
    assert.equal(gpfWins.winner, 'gpf');

    // High-interest debt -> recommends paying down debt first
    const highDebt = solveCashflowAndDebtComparison({
      salary: 28121,
      monthlyExpense: 16500,
      coopDebtRatePct: 9.5,
      planAnnualReturnRate: 0.032,
      yearsToRetire: 27,
    });
    assert.equal(highDebt.winner, 'coop');
  });

  it('computes age accurately from DOB relative to reference date', () => {
    const ref = new Date('2026-06-01T00:00:00Z');
    assert.equal(calculateAgeFromDob('1993-05-14', ref), 33);
    assert.equal(calculateAgeFromDob('1993-10-14', ref), 32);
  });

  it('stacks Civil Servant Pension with GPF monthly annuity and caps pension at 70%', () => {
    const withPension = simulateRetirement({ ...starterInput, includeGovPensionEstimate: true });
    const gpfOnly = simulateRetirement({ ...starterInput, includeGovPensionEstimate: false });

    assert.ok(withPension.estimatedGovPensionTodayValue > 0);
    assert.equal(gpfOnly.estimatedGovPensionTodayValue, 0);
    assert.ok(
      withPension.totalProjectedMonthlyTodayValue > gpfOnly.totalProjectedMonthlyTodayValue
    );

    const cappedPension = estimateCivilServantPension(50000, 42);
    assert.equal(cappedPension, 35000);
  });

  it('estimates Thai PIT tax savings and lowers net monthly out-of-pocket cost', () => {
    const lowContrib = estimateGpfTaxImpact(45000, 0.03, 0);
    const higherContrib = estimateGpfTaxImpact(45000, 0.03, 7);

    assert.ok(higherContrib.estimatedAnnualTaxSaved > lowContrib.estimatedAnnualTaxSaved);
    assert.ok(higherContrib.netMonthlyOutOfPocket < higherContrib.grossMonthlyContribution);
  });

  it('increases projected wealth with Salary-Raise Auto-Save Nudge and applies Crisis Stress Test', () => {
    const base = simulateRetirement(starterInput);
    const nudged = simulateRetirement({ ...starterInput, salaryRaiseAutoSaveRatio: 0.25 });
    assert.ok(nudged.totalProjectedFund > base.totalProjectedFund);

    const matrix = compareInvestmentPlans(starterInput);
    const moneyMarket = matrix.find((p) => p.plan.id === 'money_market')!;
    const lifePath = matrix.find((p) => p.plan.id === 'lifepath')!;
    const equity = matrix.find((p) => p.plan.id === 'equity')!;

    assert.ok(moneyMarket.crisisDipPercent < lifePath.crisisDipPercent);
    assert.ok(lifePath.crisisDipPercent < equity.crisisDipPercent);
  });

  it('preserves milestone analysis and 3-scenario helpers for mobile app reuse', () => {
    const analysis = analyzeLifeMilestones(starterInput);
    assert.ok(analysis.peakMonthlyBurden > 0);
    const scenarios = buildScenarioResults(starterInput, 'lifepath');
    assert.equal(scenarios.length, 3);
    const rec = simulateRetirement(buildRecommendedInput(starterInput));
    assert.ok(rec.totalProjectedFund >= simulateRetirement(starterInput).totalProjectedFund);
  });
});
