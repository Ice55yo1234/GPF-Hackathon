import type {
  FinancialInput,
  InvestmentPlan,
  InvestmentPlanId,
  LifeMilestone,
  LifeMilestoneId,
  MemberProfile,
  PersonaPreset,
  PersonaSegmentId,
  ScenarioDefinition,
} from '../types/lifeshift';

/**
 * Centralized GPF Configuration, Tax Brackets, Plans, and Persona Datasets.
 * Designed as UI-independent data layer for both Web and future Mobile App reuse.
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
  /** Standard Thai personal allowances assumed for illustrative PIT calculation (60k personal + 100k expense deduction) */
  STANDARD_PERSONAL_DEDUCTIONS_THB: 160_000,
  /** Statutory annual cap for GPF member contribution tax deduction */
  GPF_TAX_DEDUCTION_CAP_THB: 500_000,
} as const;

/**
 * Civil servant pension formula for GPF members (กรมบัญชีกลาง):
 * pension = average salary of last 60 months x years of service / 50, capped at 70% of that average.
 */
export const PENSION_RULES = {
  DIVISOR: 50,
  MAX_RATIO: 0.7,
  AVERAGE_MONTHS: 60,
} as const;

/** Share of monthly take-home pay committed to life-event burdens */
export const LIQUIDITY_THRESHOLDS = {
  TIGHT_RATIO: 0.3,
  STRESSED_RATIO: 0.45,
  EMERGENCY_FUND_MONTHS: 6,
} as const;

/**
 * Progressive Thai Personal Income Tax brackets (net taxable income in THB).
 */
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
    suitableForTh: 'ผู้ที่ใกล้เกษียณมาก หรือเน้นรักษาเงินต้นจากความผันผวนเป็นหลัก',
  },
  {
    id: 'fixed_income',
    nameTh: 'แผนตราสารหนี้',
    shortNameTh: 'แผนตราสารหนี้',
    annualReturnRate: 0.032,
    crisisShockFactor: 0.18,
    riskLevelTh: 'ความเสี่ยงต่ำ',
    riskScore: 2,
    allocationSummaryTh: 'พันธบัตรรัฐบาลและหุ้นกู้เอกชนคุณภาพดีระดับลงทุน ~90%+',
    suitableForTh: 'ผู้ที่รับความเสี่ยงได้น้อย ต้องการผลตอบแทนสม่ำเสมอเหนือเงินฝากประจำ',
  },
  {
    id: 'lifepath',
    nameTh: 'แผนสมดุลตามอายุ',
    shortNameTh: 'แผนสมดุลตามอายุ',
    annualReturnRate: 0.05,
    crisisShockFactor: 0.45,
    riskLevelTh: 'ปรับสมดุลความเสี่ยงอัตโนมัติ',
    riskScore: 3,
    allocationSummaryTh: 'เน้นสินทรัพย์เติบโตในวัยทำงาน และทยอยลดเสี่ยงอัตโนมัติเมื่อใกล้อายุ 60 ปี',
    suitableForTh: 'สมาชิกส่วนใหญ่ที่ต้องการเติบโตระยะยาวพร้อมเกราะลดเสี่ยงก่อนเกษียณ',
    isEsgSustainable: true,
    esgBadgeTh: 'ESG / เศรษฐกิจไทยยั่งยืน',
  },
  {
    id: 'equity',
    nameTh: 'แผนหุ้นทุน',
    shortNameTh: 'แผนหุ้นทุน',
    annualReturnRate: 0.068,
    crisisShockFactor: 0.95,
    riskLevelTh: 'ความเสี่ยงสูง',
    riskScore: 4,
    allocationSummaryTh: 'หุ้นทุนไทยและต่างประเทศที่เน้นการเติบโตระยะยาว ~80%–100%',
    suitableForTh: 'ผู้ที่มีระยะเวลาออมนานกว่า 12 ปี และรับความผันผวนระหว่างทางได้',
    isEsgSustainable: true,
    esgBadgeTh: 'ESG / เศรษฐกิจไทยยั่งยืน',
  },
];

export function getPlanById(planId: InvestmentPlanId): InvestmentPlan {
  return INVESTMENT_PLANS.find((p) => p.id === planId) ?? INVESTMENT_PLANS[2];
}

export const GPF_PERSONA_PRESETS: PersonaPreset[] = [
  {
    id: 'starter',
    badgeTh: 'กลุ่มเริ่มต้น',
    shortSwitchLabelTh: 'Starter อายุ 33',
    labelTh: 'วัยเริ่มต้นสร้างฐาน',
    taglineTh: 'อายุ 33 ปี • เงินเดือน 28,121 บาท • เงินสะสม 210,000 บาท',
    age: 33,
    salary: 28121,
    monthlyExpense: 16500,
    coopDebtRate: 5.8,
    currentSavings: 210000,
    yearsOfService: 7,
    extraSavingsPct: 0,
    includeCompensation2Pct: true,
    monthlyGoal: 30000,
    recommendedPlanId: 'lifepath',
    breakdown: {
      memberAccumulation: 78000,
      govContribution: 74000,
      initialAndCompensation: 32000,
      investmentBenefit: 26000,
    },
  },
  {
    id: 'builder',
    badgeTh: 'กลุ่มสร้างตัว',
    shortSwitchLabelTh: 'Builder อายุ 38',
    labelTh: 'วัยเร่งสร้างความมั่งคั่ง',
    taglineTh: 'อายุ 38 ปี • เงินเดือน 37,690 บาท • เงินสะสม 485,000 บาท',
    age: 38,
    salary: 37690,
    monthlyExpense: 22500,
    coopDebtRate: 5.5,
    currentSavings: 485000,
    yearsOfService: 13,
    extraSavingsPct: 2,
    includeCompensation2Pct: true,
    monthlyGoal: 35000,
    recommendedPlanId: 'lifepath',
    breakdown: {
      memberAccumulation: 185000,
      govContribution: 152000,
      initialAndCompensation: 76000,
      investmentBenefit: 72000,
    },
  },
  {
    id: 'protector',
    badgeTh: 'กลุ่มใกล้เกษียณ',
    shortSwitchLabelTh: 'Protector อายุ 46',
    labelTh: 'วัยคุ้มครองเงินก้อนก่อนเกษียณ',
    taglineTh: 'อายุ 46 ปี • เงินเดือน 51,160 บาท • เงินสะสม 1,320,000 บาท',
    age: 46,
    salary: 51160,
    monthlyExpense: 28000,
    coopDebtRate: 5.0,
    currentSavings: 1320000,
    yearsOfService: 21,
    extraSavingsPct: 3,
    includeCompensation2Pct: true,
    monthlyGoal: 42000,
    recommendedPlanId: 'lifepath',
    breakdown: {
      memberAccumulation: 475000,
      govContribution: 392000,
      initialAndCompensation: 198000,
      investmentBenefit: 255000,
    },
  },
];

export function getPersonaById(id: PersonaSegmentId): PersonaPreset {
  return GPF_PERSONA_PRESETS.find((p) => p.id === id) ?? GPF_PERSONA_PRESETS[0];
}

export function buildMemberFromPersona(persona: PersonaPreset): MemberProfile {
  const birthYear = new Date().getFullYear() - persona.age;
  const defaultNames: Record<PersonaSegmentId, { name: string; email: string; phone: string }> = {
    starter: {
      name: 'พิมพ์ชนก ใจดี',
      email: 'pimchanok.demo@lifeshift.local',
      phone: '089-000-1024',
    },
    builder: {
      name: 'กิตติพงศ์ มั่นคง',
      email: 'kittipong.demo@lifeshift.local',
      phone: '086-000-2048',
    },
    protector: {
      name: 'สุภาวดี รัตนโชติ',
      email: 'supawadee.demo@lifeshift.local',
      phone: '081-000-3072',
    },
  };
  const info = defaultNames[persona.id];
  return {
    id: `demo-${persona.id}`,
    personaId: persona.id,
    fullName: info.name,
    dateOfBirth: `${birthYear}-05-14`,
    phone: info.phone,
    email: info.email,
    currentSalary: persona.salary,
    yearsOfService: persona.yearsOfService,
    currentSavings: persona.currentSavings,
    savingsBreakdown: { ...persona.breakdown },
    extraSavingsPct: persona.extraSavingsPct,
    includeCompensation2Pct: persona.includeCompensation2Pct,
    retirementAge: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_AGE,
    retirementIncomeGoal: persona.monthlyGoal,
    selectedPlanId: persona.recommendedPlanId,
    includeGovPensionEstimate: true,
    salaryGrowthRate: GPF_RULES_CONFIG.DEFAULT_SALARY_GROWTH_RATE,
    inflationRate: GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE,
  };
}

export function buildGuestInputFromPersona(persona: PersonaPreset): FinancialInput {
  const plan = getPlanById(persona.recommendedPlanId);
  return {
    mode: 'guest',
    personaId: persona.id,
    currentAge: persona.age,
    retirementAge: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_AGE,
    currentSalary: persona.salary,
    salaryGrowthRate: GPF_RULES_CONFIG.DEFAULT_SALARY_GROWTH_RATE,
    inflationRate: GPF_RULES_CONFIG.DEFAULT_INFLATION_RATE,
    yearsOfService: persona.yearsOfService,
    currentSavings: persona.currentSavings,
    basicMemberRate: GPF_RULES_CONFIG.BASIC_MEMBER_RATE,
    extraSavingsPct: persona.extraSavingsPct,
    govMatchRate: GPF_RULES_CONFIG.GOV_MATCH_RATE,
    includeCompensation2Pct: persona.includeCompensation2Pct,
    annualReturnRate: plan.annualReturnRate,
    crisisShockFactor: plan.crisisShockFactor,
    crisisStressTest: false,
    salaryRaiseAutoSaveRatio: 0,
    retirementYears: GPF_RULES_CONFIG.DEFAULT_RETIREMENT_YEARS,
    postRetirementReturnRate: GPF_RULES_CONFIG.DEFAULT_POST_RETIREMENT_RETURN,
    monthlyGoal: persona.monthlyGoal,
    includeGovPensionEstimate: true,
    savingsBreakdown: { ...persona.breakdown },
  };
}

export const GUEST_DEFAULT_INPUT: FinancialInput = buildGuestInputFromPersona(
  GPF_PERSONA_PRESETS[0]
);

export const DEMO_MEMBER_PRESETS: MemberProfile[] =
  GPF_PERSONA_PRESETS.map(buildMemberFromPersona);

export interface GlossaryItem {
  termTh: string;
  plainMeaningTh: string;
  exampleTh: string;
  category: 'gpf' | 'planning' | 'investing';
}

export const FINANCIAL_GLOSSARY: GlossaryItem[] = [
  {
    termTh: 'โครงสร้างเงิน 3% + 3% + 2% และออมเพิ่ม กบข.',
    plainMeaningTh:
      'สมาชิก กบข. หักเงินสะสมพื้นฐาน 3% รัฐสมทบให้อีก 3% และอาจมีเงินชดเชย 2% ตามสิทธิ นอกจากนี้สมาชิกยังเลือกออมเพิ่มได้ตั้งแต่ 0% ถึง 27% รวมสูงสุด 30% ของเงินเดือน',
    exampleTh:
      'เงินเดือน 28,121 บาท หากออมเพิ่มอีก 2% จะมีเงินของคุณ 5% + รัฐสมทบและชดเชย 5% รวมเข้าบัญชีเดือนละกว่า 2,812 บาท',
    category: 'gpf',
  },
  {
    termTh: 'อำนาจซื้อวันนี้หลังปรับเงินเฟ้อ',
    plainMeaningTh:
      'ค่าครองชีพในอีก 20–25 ปีข้างหน้าจะสูงขึ้นตามเงินเฟ้อ ระบบจึงแปลงเงินในอนาคตกลับมาเป็นมูลค่าเงินวันนี้ เพื่อให้เทียบกับค่าใช้จ่ายปัจจุบันได้ตรงความจริง',
    exampleTh:
      'หากเห็นรายได้เทียบอำนาจซื้อวันนี้ 32,000 บาท/เดือน หมายถึงใช้ชีวิตได้เทียบเท่าเงิน 32,000 บาทในยุคปัจจุบัน',
    category: 'planning',
  },
  {
    termTh: 'สิทธิประโยชน์ทางภาษีจากเงินออม กบข.',
    plainMeaningTh:
      'เงินสะสมและเงินออมเพิ่ม กบข. สามารถนำไปหักลดหย่อนภาษีเงินได้บุคคลธรรมดาตามจริง (ตามเพดานที่กฎหมายกำหนด) ทำให้เงินที่จ่ายออกจากกระเป๋าจริงน้อยกว่าตัวเลขที่ออม',
    exampleTh:
      'ผู้มีฐานภาษี 10% เมื่อออมเพิ่มเดือนละ 2,000 บาท จะช่วยประหยัดภาษีได้ราว 2,400 บาทต่อปี',
    category: 'gpf',
  },
  {
    termTh: 'เทคนิคออมอัตโนมัติจากรอบเงินเดือนขึ้น',
    plainMeaningTh:
      'แบ่งเพียง 20%–30% ของเงินเดือนส่วนที่ปรับขึ้นในรอบ เม.ย. และ ต.ค. มาเติมเข้าออมเพิ่ม กบข. เงินรับจริงในมือยังคงเพิ่มขึ้นอยู่โดยไม่รู้สึกตึงมือ',
    exampleTh:
      'เงินเดือนขึ้น 1,500 บาท แบ่งมาออมเพิ่ม 375 บาท คุณยังมีเงินใช้เพิ่มเดือนละ 1,125 บาทเหมือนเดิม',
    category: 'planning',
  },
  {
    termTh: 'แผนสมดุลตามอายุและการลดเสี่ยงก่อนเกษียณ',
    plainMeaningTh:
      'ระบบช่วยปรับสัดส่วนสินทรัพย์อัตโนมัติ วัยทำงานเน้นเติบโต พอใกล้ 60 ปีจะค่อยๆ ย้ายเข้าตราสารหนี้เพื่อป้องกันเงินก้อนลดลงแรงหากตลาดผันผวน',
    exampleTh:
      'เมื่อทดสอบวิกฤตตลาดลดลง 20% แผนสมดุลตามอายุและแผนตราสารหนี้จะเสียหายน้อยกว่าแผนหุ้นทุนล้วนชัดเจน',
    category: 'investing',
  },
  {
    termTh: 'บำนาญข้าราชการร่วมกับเงินก้อน กบข.',
    plainMeaningTh:
      'ข้าราชการที่เข้าเกณฑ์รับบำนาญจะได้รับบำนาญรายเดือนจากรัฐ ควบคู่กับเงินก้อน กบข. ที่ช่วยเป็นเบาะสำรองค่ารักษาพยาบาลและค่าครองชีพที่สูงขึ้น',
    exampleTh:
      'บำนาญดูแลรายจ่ายประจำทุกเดือน ส่วนเงินก้อน กบข. เพิ่มความยืดหยุ่นและความอุ่นใจตลอดวัยเกษียณ',
    category: 'gpf',
  },
];

/**
 * Interactive civil servant life milestones shown on the projection timeline.
 * Burdens reduce monthly liquidity (take-home pay) but never the GPF balance itself;
 * relief events redirect freed cash into extra GPF savings.
 */
export const LIFE_MILESTONES: LifeMilestone[] = [
  {
    id: 'housing',
    startAge: 35,
    endAge: 55,
    titleTh: 'อายุ 35: ผ่อนที่อยู่อาศัย',
    shortTh: 'ผ่อนบ้าน',
    descriptionTh: 'ผ่อนชำระสินเชื่อที่อยู่อาศัยเดือนละ 11,000 บาท ระยะเวลา 20 ปี',
    monthlyBurden: 11000,
    extraSavingsBoostPct: 0,
    tone: 'burden',
    welfareTipTh:
      'พิจารณาสินเชื่อสวัสดิการที่อยู่อาศัยสำหรับข้าราชการผ่านธนาคารของรัฐ และทบทวนการรีไฟแนนซ์ทุก 3 ปีเพื่อลดภาระดอกเบี้ย',
  },
  {
    id: 'parent_care',
    startAge: 40,
    endAge: 60,
    titleTh: 'อายุ 40: ดูแลบุพการี',
    shortTh: 'ดูแลพ่อแม่',
    descriptionTh: 'ค่าใช้จ่ายดูแลบิดามารดาเดือนละ 4,000 บาท',
    monthlyBurden: 4000,
    extraSavingsBoostPct: 0,
    tone: 'burden',
    welfareTipTh:
      'ใช้สิทธิเบิกค่ารักษาพยาบาลบิดามารดาของข้าราชการตามระเบียบกรมบัญชีกลาง เพื่อลดเงินสดที่ต้องจ่ายเอง',
  },
  {
    id: 'child_education',
    startAge: 45,
    endAge: 55,
    titleTh: 'อายุ 45: ค่าการศึกษาบุตร',
    shortTh: 'การศึกษาบุตร',
    descriptionTh: 'ค่าเล่าเรียนและค่าใช้จ่ายการศึกษาบุตรเดือนละ 7,000 บาท ระยะเวลา 10 ปี',
    monthlyBurden: 7000,
    extraSavingsBoostPct: 0,
    tone: 'burden',
    welfareTipTh:
      'ใช้สิทธิเงินสวัสดิการเกี่ยวกับการศึกษาของบุตรข้าราชการ และทยอยเก็บเงินสำรองการศึกษาแยกบัญชีล่วงหน้า',
  },
  {
    id: 'debt_free',
    startAge: 55,
    endAge: 60,
    titleTh: 'อายุ 55: ปลอดภาระหนี้สิน',
    shortTh: 'ปลอดหนี้',
    descriptionTh: 'ผ่อนบ้านครบและบุตรเรียนจบ นำเงินที่ว่างบางส่วนมาออมเพิ่ม กบข. อีก 3%',
    monthlyBurden: 0,
    extraSavingsBoostPct: 3,
    tone: 'relief',
    welfareTipTh:
      'ช่วง 5 ปีสุดท้ายก่อนเกษียณเป็นโอกาสทองในการเร่งออม และเริ่มทยอยลดความเสี่ยงของพอร์ตลงทุน',
  },
];

export const DEFAULT_ACTIVE_MILESTONES: LifeMilestoneId[] = ['housing', 'child_education', 'debt_free'];

export function getMilestonesByIds(ids: LifeMilestoneId[]): LifeMilestone[] {
  return LIFE_MILESTONES.filter((m) => ids.includes(m.id));
}

/**
 * 3-scenario decision matrix definitions.
 */
export const SCENARIO_DEFINITIONS: ScenarioDefinition[] = [
  {
    id: 'baseline',
    titleTh: 'แผนปัจจุบัน',
    subtitleTh: 'คงอัตราออมและแผนลงทุนเดิมไว้ทั้งหมด',
    extraPctDelta: 0,
    raiseNudgeRatio: 0,
  },
  {
    id: 'step_up',
    titleTh: 'แผนขยับทีละน้อย',
    subtitleTh: 'ออมเพิ่ม +2% จากรอบเงินเดือนขึ้น และนำ 20% ของส่วนที่ขึ้นทุกปีมาออมต่อ',
    extraPctDelta: 2,
    raiseNudgeRatio: 0.2,
  },
  {
    id: 'optimal',
    titleTh: 'แผนเติบโตยั่งยืน',
    subtitleTh: 'ออมเพิ่ม +5% ร่วมกับแผนสมดุลตามอายุที่คัดเลือกสินทรัพย์ ESG',
    extraPctDelta: 5,
    raiseNudgeRatio: 0.25,
    planOverride: 'lifepath',
  },
];
