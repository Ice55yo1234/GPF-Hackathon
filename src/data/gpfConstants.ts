import type {
  InvestmentPlan,
  InvestmentPlanId,
  PersonalPlanData,
} from '../types/lifeshift';

/**
 * Official GPF & Thai Fiscal Constants (พ.ร.บ. กบข. และประมวลรัษฎากร ภ.ง.ด.91).
 * Zero UI dependencies — shared across Web Platform and Mobile App.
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
  /** มาตรา 42 ทวิ: หักค่าใช้จ่ายเงินเดือนร้อยละ 50 แต่ไม่เกิน 100,000 บาท */
  EXPENSE_DEDUCTION_RATE: 0.5,
  EXPENSE_DEDUCTION_MAX_THB: 100_000,
  /** มาตรา 47: ค่าลดหย่อนส่วนตัวผู้มีเงินได้ 60,000 บาท */
  PERSONAL_ALLOWANCE_THB: 60_000,
  /** เพดานลดหย่อนเงินสะสมเข้ากองทุน กบข. สูงสุดไม่เกิน 500,000 บาทต่อปีภาษี */
  GPF_TAX_DEDUCTION_CAP_THB: 500_000,
} as const;

export const PENSION_RULES = {
  DIVISOR: 50,
  MAX_RATIO: 0.7,
  AVERAGE_MONTHS: 60,
} as const;

/**
 * บัญชีอัตราภาษีเงินได้บุคคลธรรมดา (ภ.ง.ด.91) ตามขั้นเงินได้สุทธิ
 */
export const THAI_PIT_BRACKETS: ReadonlyArray<{
  min: number;
  upTo: number;
  rate: number;
  labelTh: string;
}> = [
  { min: 0, upTo: 150_000, rate: 0, labelTh: '0 – 150,000 บาท (ยกเว้นภาษี 0%)' },
  { min: 150_001, upTo: 300_000, rate: 0.05, labelTh: '150,001 – 300,000 บาท (5%)' },
  { min: 300_001, upTo: 500_000, rate: 0.1, labelTh: '300,001 – 500,000 บาท (10%)' },
  { min: 500_001, upTo: 750_000, rate: 0.15, labelTh: '500_001 – 750,000 บาท (15%)' },
  { min: 750_001, upTo: 1_000_000, rate: 0.2, labelTh: '750,001 – 1,000,000 บาท (20%)' },
  { min: 1_000_001, upTo: 2_000_000, rate: 0.25, labelTh: '1,000,001 – 2,000,000 บาท (25%)' },
  { min: 2_000_001, upTo: 5_000_000, rate: 0.3, labelTh: '2,000,001 – 5,000,000 บาท (30%)' },
  { min: 5_000_001, upTo: Infinity, rate: 0.35, labelTh: 'มากกว่า 5,000,000 บาทขึ้นไป (35%)' },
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
    allocationSummaryTh: 'เงินฝาก ตั๋วเงินคลัง และตราสารหนี้ภาครัฐระยะสั้นสภาพคล่องสูง 100%',
    suitableForTh: 'ข้าราชการที่ใกล้เกษียณใน 1–3 ปี และเน้นคุ้มครองเงินต้นสูงสุด',
  },
  {
    id: 'fixed_income',
    nameTh: 'แผนตราสารหนี้',
    shortNameTh: 'แผนตราสารหนี้',
    annualReturnRate: 0.032,
    crisisShockFactor: 0.18,
    riskLevelTh: 'ความเสี่ยงต่ำ',
    riskScore: 2,
    allocationSummaryTh: 'พันธบัตรรัฐบาลและตราสารหนี้ภาคเอกชนชั้นดีระดับลงทุนกว่า 90%',
    suitableForTh: 'ผู้ที่รับความผันผวนได้น้อย ต้องการผลตอบแทนสม่ำเสมอเหนือเงินฝากประจำ',
  },
  {
    id: 'lifepath',
    nameTh: 'แผนสมดุลตามอายุ',
    shortNameTh: 'แผนสมดุลตามอายุ',
    annualReturnRate: 0.05,
    crisisShockFactor: 0.45,
    riskLevelTh: 'ปรับสมดุลความเสี่ยงอัตโนมัติตามวัย',
    riskScore: 3,
    allocationSummaryTh: 'จัดสรรสินทรัพย์เติบโตในวัยทำงาน และทยอยปรับลดความเสี่ยงอัตโนมัติเมื่อใกล้อายุ 60 ปี',
    suitableForTh: 'สมาชิกทุกช่วงวัยที่ต้องการเติบโตระยะยาวควบคู่ระบบลดความเสี่ยงอัตโนมัติก่อนเกษียณ',
    isEsgSustainable: true,
    esgBadgeTh: 'ESG & เศรษฐกิจไทยยั่งยืน',
  },
  {
    id: 'equity',
    nameTh: 'แผนหุ้นทุน',
    shortNameTh: 'แผนหุ้นทุน',
    annualReturnRate: 0.068,
    crisisShockFactor: 0.95,
    riskLevelTh: 'ความเสี่ยงสูง',
    riskScore: 4,
    allocationSummaryTh: 'ตราสารทุนไทยและต่างประเทศที่ผ่านเกณฑ์ธรรมาภิบาลและความยั่งยืนเพื่อการเติบโตระยะยาว',
    suitableForTh: 'ข้าราชการที่มีระยะเวลาสะสมเหลือมากกว่า 12 ปี และรับความผันผวนระยะสั้นได้',
    isEsgSustainable: true,
    esgBadgeTh: 'ESG & เศรษฐกิจไทยยั่งยืน',
  },
];

export function getPlanById(planId: InvestmentPlanId): InvestmentPlan {
  return INVESTMENT_PLANS.find((p) => p.id === planId) ?? INVESTMENT_PLANS[2];
}

export const INITIAL_PERSONAL_PLAN: PersonalPlanData = {
  fullName: '',
  email: '',
  age: 35,
  yearsOfService: 10,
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
