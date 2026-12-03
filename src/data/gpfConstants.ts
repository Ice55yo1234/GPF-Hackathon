import type {
  InvestmentPlan,
  InvestmentPlanId,
  PersonalPlanData,
} from '../types/lifeshift';

/**
 * Centralized GPF Regulatory Constants, Tax Brackets, and Investment Plan Configurations.
 * Shared across Web Studio and upcoming Mobile App (`LIFE//SHIFT Pocket`).
 */
export const GPF_RULES_CONFIG = {
  BASIC_MEMBER_RATE: 0.03,
  GOV_MATCH_RATE: 0.03,
  COMPENSATION_RATE: 0.02,
  MAX_TOTAL_MEMBER_PCT: 30,
  MAX_EXTRA_SAVINGS_PCT: 27,
  DEFAULT_INFLATION_RATE: 0.025,
  DEFAULT_SALARY_GROWTH_RATE: 0.035,
  DEFAULT_RETIREMENT_AGE: 60,
  DEFAULT_RETIREMENT_YEARS: 25,
  DEFAULT_POST_RETIREMENT_RETURN: 0.025,
  CRISIS_MARKET_DIP_RATE: 0.2,
  STANDARD_PERSONAL_DEDUCTIONS_THB: 160_000,
  GPF_TAX_DEDUCTION_CAP_THB: 500_000,
} as const;

export const PENSION_RULES = {
  DIVISOR: 50,
  MAX_RATIO: 0.7,
  AVERAGE_MONTHS: 60,
} as const;

export const THAI_PIT_BRACKETS: ReadonlyArray<{ upTo: number; rate: number }> = [
  { upTo: 150_000, rate: 0 },
  { upTo: 300_000, rate: 0.05 },
  { upTo: 500_000, rate: 0.1 },
  { upTo: 750_000, rate: 0.15 },
  { upTo: 1_000_000, rate: 0.2 },
  { upTo: 2_000_000, rate: 0.25 },
  { upTo: 5_000_000, rate: 0.3 },
  { upTo: Infinity, rate: 0.35 },
];

export const INVESTMENT_PLANS: InvestmentPlan[] = [
  {
    id: 'money_market',
    nameTh: 'แผนตลาดเงิน',
    shortNameTh: 'แผนตลาดเงิน',
    annualReturnRate: 0.022,
    crisisShockFactor: 0.05,
    riskLevelTh: 'ความเสี่ยงต่ำมาก',
    riskScore: 1,
    allocationSummaryTh: 'เงินฝาก ตั๋วเงินคลัง และตราสารหนี้ระยะสั้นสภาพคล่องสูง 100%',
    suitableForTh: 'ข้าราชการที่ใกล้เกษียณใน 1–3 ปี และต้องการรักษาเงินต้นเป็นหลัก',
  },
  {
    id: 'fixed_income',
    nameTh: 'แผนตราสารหนี้',
    shortNameTh: 'แผนตราสารหนี้',
    annualReturnRate: 0.032,
    crisisShockFactor: 0.18,
    riskLevelTh: 'ความเสี่ยงต่ำ',
    riskScore: 2,
    allocationSummaryTh: 'พันธบัตรรัฐบาลและหุ้นกู้เอกชนคุณภาพดีระดับลงทุนกว่า 90%',
    suitableForTh: 'ผู้ที่รับความผันผวนได้น้อย ต้องการผลตอบแทนสม่ำเสมอเหนือเงินฝากประจำ',
  },
  {
    id: 'lifepath',
    nameTh: 'แผนสมดุลตามอายุ',
    shortNameTh: 'แผนสมดุลตามอายุ',
    annualReturnRate: 0.05,
    crisisShockFactor: 0.45,
    riskLevelTh: 'ปรับสัดส่วนอัตโนมัติตามวัย',
    riskScore: 3,
    allocationSummaryTh: 'เน้นสินทรัพย์เติบโตในวัยทำงาน และทยอยลดเสี่ยงอัตโนมัติเมื่อใกล้อายุ 60 ปี',
    suitableForTh: 'สมาชิกทุกช่วงวัยที่ต้องการเติบโตระยะยาวพร้อมเกราะลดความเสี่ยงก่อนเกษียณ',
    isEsgSustainable: true,
    esgBadgeTh: 'ESG ยั่งยืน',
  },
  {
    id: 'equity',
    nameTh: 'แผนหุ้นทุน',
    shortNameTh: 'แผนหุ้นทุน',
    annualReturnRate: 0.068,
    crisisShockFactor: 0.95,
    riskLevelTh: 'ความเสี่ยงสูง',
    riskScore: 4,
    allocationSummaryTh: 'ตราสารทุนไทยและต่างประเทศที่คัดสรรตามหลักธรรมาภิบาลเพื่อการเติบโตระยะยาว',
    suitableForTh: 'ข้าราชการที่มีระยะเวลาออมเหลือมากกว่า 12 ปี และรับความผันผวนระหว่างทางได้',
    isEsgSustainable: true,
    esgBadgeTh: 'ESG ยั่งยืน',
  },
];

export function getPlanById(planId: InvestmentPlanId): InvestmentPlan {
  return INVESTMENT_PLANS.find((p) => p.id === planId) ?? INVESTMENT_PLANS[2];
}

/**
 * Neutral starting baseline for first-time visitors before entering their personal numbers.
 */
export const INITIAL_PERSONAL_PLAN: PersonalPlanData = {
  fullName: '',
  email: '',
  age: 35,
  salary: 32000,
  monthlyExpense: 18500,
  coopDebtRate: 5.5,
  currentGpfBalance: 280000,
  extraSavingPct: 3,
  selectedPlan: 'lifepath',
  targetRetirementIncome: 35000,
  includeGovPensionEstimate: true,
  includeCompensation2Pct: true,
};
