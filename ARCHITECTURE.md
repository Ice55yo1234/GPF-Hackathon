# สถาปัตยกรรมระบบและมาตรฐานความปลอดภัย LIFE//SHIFT

**รหัสทีม:** `GPF024A` | **ชื่อทีม:** `หมวกฟาง` | **คลังซอร์สโค้ด:** `GPF-Hackathon`

เอกสารฉบับนี้อธิบายสถาปัตยกรรมเชิงวิศวกรรม โครงสร้างข้อมูล มาตรการเข้ารหัสลับตามหลักการคุ้มครองข้อมูลส่วนบุคคล (PDPA) การออกแบบระบบการเข้าถึง (Accessibility) และแนวทางการขยายระบบจากเว็บแพลตฟอร์มสู่ระบบคลาวด์และแอปพลิเคชันมือถือของ **LIFE//SHIFT**

---

## 1. ภาพรวมโครงการและโจทย์ปัญหาเชิงระบบ

ระบบการเงินของข้าราชการมีความเฉพาะตัวที่แตกต่างจากพนักงานเอกชนทั่วไป กล่าวคือมีทั้ง **เงินบำนาญรายเดือนจากกรมบัญชีกลาง**, **เงินสะสมและเงินสมทบในกองทุน กบข. (3% + 3% + เงินชดเชย 2%)**, **สิทธิออมเพิ่มสูงสุดรวม 30% เพื่อลดหย่อนภาษี** และ **สินเชื่อสวัสดิการสหกรณ์ออมทรัพย์**

ปัญหาหลักของเครื่องมือคำนวณเกษียณทั่วไปคือการแยกส่วนข้อมูลเหล่านี้ออกจากกัน ทำให้ข้าราชการประเมินไม่ได้ว่าตนเองสามารถออมเพิ่มได้กี่เปอร์เซ็นต์โดยไม่กระทบสภาพคล่องวันนี้ และควรบริหารหนี้สหกรณ์ควบคู่กับการออมอย่างไร **LIFE//SHIFT** จึงถูกออกแบบเป็นเครื่องมือแก้ปัญหาแบบครบวงจรใน 3 ขั้นตอนต่อเนื่อง:
1. **วิเคราะห์สภาพคล่องและหนี้วันนี้ (`เช็กความไหววันนี้`)**
2. **จำลองผลลัพธ์ระยะยาวร่วมกับบำนาญและแผนลงทุน (`จำลองอนาคต & เลือกแผน`)**
3. **แปลงผลลัพธ์เป็นขั้นตอนปฏิบัติจริงบนแอป My GPF (`โพยตั้งค่า My GPF`)**

---

## 2. สถาปัตยกรรมระบบเชิงชั้น (Layered System Architecture)

ระบบแบ่งความรับผิดชอบออกเป็น 4 ชั้นอิสระ เพื่อรับประกันความถูกต้องของการคำนวณ ความปลอดภัยของข้อมูล และความยืดหยุ่นในการบำรุงรักษา:

```mermaid
flowchart TB
    subgraph L1["1. ชั้นส่วนติดต่อผู้ใช้ระดับสถาบัน (Presentation Layer - React 19 + TypeScript)"]
        UI_SHELL["App.tsx + Header (Top Utility Bar & Dropdown Nav) + MegaFooter 5 คอลัมน์"]
        UI_TABS["HomeWorkspace / PlanningWorkspace / FutureWorkspace / InvestWorkspace / ReportWorkspace"]
        UI_MODALS["AuthModal / PdpaModal / InstitutionalInfoModal"]
        UI_CHART["ComparisonAreaChart: กราฟ SVG เปรียบเทียบเส้นทางความมั่งคั่ง"]
    end

    subgraph L2["2. ชั้นเครื่องยนต์คำนวณทางการเงิน (Pure Domain Engine Layer)"]
        ENGINE_CALC["src/utils/gpfCalculator.ts"]
        ENGINE_CONST["src/data/gpfConstants.ts"]
    end

    subgraph L3["3. ชั้นความปลอดภัยและสิทธิส่วนบุคคล (Security & PDPA Service Layer)"]
        SVC_AUTH["src/services/authService.ts"]
        WEB_CRYPTO["Browser Web Crypto API (SHA-256 Password Digest + AES-256-GCM)"]
    end

    subgraph L4["4. ชั้นจัดเก็บข้อมูล (Storage Repository Pattern Layer)"]
        IFACE["IStorageRepository Interface"]
        REPO_LOCAL["LocalEncryptedRepository (ใช้งานหลักระยะที่ 1 บน GitHub Pages)"]
        REPO_SUPA["SupabaseRepository (พร้อมเชื่อมต่อ PostgreSQL + RLS ในระยะที่ 2)"]
    end

    UI_SHELL --> UI_TABS
    UI_SHELL --> UI_MODALS
    UI_TABS --> UI_CHART
    UI_TABS --> ENGINE_CALC
    ENGINE_CALC --> ENGINE_CONST
    UI_SHELL --> SVC_AUTH
    UI_MODALS --> SVC_AUTH
    SVC_AUTH --> WEB_CRYPTO
    SVC_AUTH --> IFACE
    IFACE --> REPO_LOCAL
    IFACE -.-> REPO_SUPA
```

### รายละเอียดแต่ละชั้นสถาปัตยกรรม

#### 2.1 ชั้นส่วนติดต่อผู้ใช้ (Presentation Layer)
- พัฒนาด้วย **React 19** และ **TypeScript แบบเข้มงวด (`strict: true`)**
- วาดกราฟเปรียบเทียบด้วย SVG คุณภาพสูง (`ComparisonAreaChart.tsx`) โดยไม่พึ่งพาไลบรารีกราฟขนาดใหญ่ ทำให้ไฟล์ชุดติดตั้งมีความเบาและโหลดเร็วแม้ใช้งานผ่านเครือข่ายมือถือในต่างจังหวัด

#### 2.2 ชั้นเครื่องยนต์คำนวณทางการเงิน (`src/utils/gpfCalculator.ts`)
เป็นฟังก์ชันบริสุทธิ์ (Pure Functions) ที่ไม่มีการอ้างอิง DOM หรือตัวแปรสถานะของ React ประกอบด้วยโมดูลย่อยดังนี้:
- **โมดูลภาษีเงินได้บุคคลธรรมดา (`calculateThaiIncomeTax`, `estimateGpfTaxImpact`):** คำนวณภาษีขั้นบันได 0%–35% และประเมินเงินประหยัดภาษีรายปี/รายเดือนจากการออมเพิ่ม กบข. (สูงสุดไม่เกินเพดานลดหย่อน 500,000 บาท)
- **โมดูลวิเคราะห์กระแสเงินสดและหนี้สหกรณ์ (`solveCashflowAndDebtComparison`):** คำนวณรายรับสุทธิหลังหัก กบข. พื้นฐาน 3% และภาษี จากนั้นจัดสรรสัดส่วนที่ปลอดภัยต่อสภาพคล่องรายเดือน และคำนวณอัตราผลตอบแทนทบต้นสุทธิรวมเครดิตภาษีเทียบกับดอกเบี้ยเงินกู้สหกรณ์
- **โมดูลจำลองความมั่งคั่งและบำนาญ (`simulateRetirement`, `estimateCivilServantPension`):** จำลองการทบต้นรายเดือนตลอดอายุราชการที่เหลือ คำนวณบำนาญตามสูตรกรมบัญชีกลาง `(เงินเดือนเฉลี่ย 60 เดือนสุดท้าย × อายุราชการรวม) ÷ 50` (เพดาน 70%) ปรับลดค่าเงินเฟ้อ 2.5% ต่อปีเป็นอำนาจซื้อปัจจุบัน และจำลองแรงกระแทกวิกฤตตลาด -20%

#### 2.3 ชั้นความปลอดภัยและการยืนยันตัวตน (`src/services/authService.ts`)
```mermaid
sequenceDiagram
    participant U as ผู้ใช้งาน
    participant A as authService.ts
    participant C as Web Crypto API
    participant R as IStorageRepository

    U->>A: สมัครสมาชิก (ชื่อ, อีเมล, รหัสผ่าน, ยินยอม PDPA)
    A->>A: ตรวจสอบรูปแบบอีเมล ความยาวรหัสผ่าน และสถานะยินยอม PDPA
    A->>C: สุ่ม Salt ขนาด 128 บิต + คำนวณ SHA-256(salt:password)
    C-->>A: คืนค่า passwordHashHex (ทิ้งรหัสผ่านต้นฉบับทันที)
    A->>C: เข้ารหัสข้อมูลแผนการเงินด้วย AES-256-GCM + สุ่ม IV 96 บิต
    C-->>A: คืนค่า Ciphertext
    A->>R: บันทึกข้อมูลบัญชีและแผนการเงินที่เข้ารหัสแล้ว
    R-->>U: สร้างเซสชันและเข้าใช้งานทันที
```

#### 2.4 ชั้นจัดเก็บข้อมูลแบบสลับผู้ให้บริการได้ (`src/services/storageRepository.ts`)
- **ระยะที่ 1 (`LocalEncryptedRepository` — เปิดใช้งานปัจจุบัน):** จัดเก็บข้อมูลที่ผ่านการเข้ารหัส `AES-256-GCM` ลงในพื้นที่จัดเก็บของเบราว์เซอร์ ทำให้เว็บที่เผยแพร่บน **GitHub Pages** สามารถสมัครสมาชิก เข้าสู่ระบบ บันทึกแผน ส่งออก JSON และลบบัญชีได้ครบ 100% โดยไม่เกิดปัญหาเซิร์ฟเวอร์ภายนอกล่ม
- **ระยะที่ 2 (`SupabaseRepository` — เตรียมโครงสร้างพร้อมใช้งาน):** เชื่อมต่อกับตาราง `public.member_plans` บน **Supabase PostgreSQL** ที่เปิดใช้งาน **Row Level Security (RLS)** (`auth.uid() = user_id` ตามสคริปต์ใน `supabase/schema.sql`) และรองรับการต่อยอดด้วย Supabase Edge Functions สำหรับตรวจสอบสิทธิ์ภายนอก

---

## 3. สถาปัตยกรรมข้อมูลและความปลอดภัยตามหลัก PDPA

### 3.1 โครงสร้างข้อมูลที่จัดเก็บ (`PersonalPlanData` & `StoredUserAccount`)

```mermaid
erDiagram
    USER_ACCOUNT ||--|| ENCRYPTED_MEMBER_PLAN : owns
    USER_ACCOUNT {
        uuid userId PK
        string fullName
        string email UK
        string passwordSaltHex
        string passwordHashHex
        boolean pdpaConsented
        datetime pdpaConsentedAt
        string pdpaConsentVersion
        datetime createdAt
        datetime updatedAt
    }
    ENCRYPTED_MEMBER_PLAN {
        uuid userId FK
        int age
        int yearsOfService
        numeric salary
        numeric monthlyExpense
        numeric coopDebtRate
        numeric currentGpfBalance
        numeric extraSavingPct
        string selectedPlan
        numeric targetRetirementIncome
        boolean includeGovPensionEstimate
        boolean includeCompensation2Pct
    }
```

### 3.2 ตารางจำแนกข้อมูลตามหลัก Privacy-by-Design

| รายการข้อมูล | วัตถุประสงค์การใช้งาน | การจัดเก็บ | เหตุผลด้านความปลอดภัยและ PDPA |
| :--- | :--- | :--- | :--- |
| `fullName`, `email` | ระบุบัญชีเจ้าของแผนและพิมพ์หัวกระดาษใบสรุปส่วนตัว | จัดเก็บเมื่อได้รับความยินยอม | ใช้เฉพาะการแสดงผลและเข้าสู่ระบบ |
| `age`, `salary`, `monthlyExpense`, `coopDebtRate` | คำนวณระยะเวลาเกษียณ สภาพคล่องรายวัน และเปรียบเทียบหนี้สหกรณ์ | เข้ารหัส `AES-256-GCM` | ข้อมูลการเงินส่วนบุคคลต้องเข้ารหัสขณะจัดเก็บ |
| `currentGpfBalance`, `extraSavingPct`, `selectedPlan`, `targetRetirementIncome` | จำลองเงินก้อน กบข. บำนาญ และสร้างโพยตั้งค่า My GPF | เข้ารหัส `AES-256-GCM` | ป้องกันการอ่านข้อมูลโดยตรงจากพื้นที่จัดเก็บ |
| **เลขประจำตัวประชาชน 13 หลัก** | ไม่ใช้ในการคำนวณแผนการเงิน | **ห้ามจัดเก็บเด็ดขาด** | ลดความเสี่ยงข้อมูลระบุตัวตนระดับอ่อนไหวสูง |
| **เลขบัญชีธนาคาร / รหัสผ่าน My GPF** | ระบบไม่ได้ทำธุรกรรมโอนเงินแทนสมาชิก | **ห้ามจัดเก็บเด็ดขาด** | ปิดช่องโหว่ความเสียหายทางการเงิน 100% |

---

## 4. การออกแบบ UX/UI และมาตรฐานการเข้าถึง (Accessibility)

1. **ระบบสีที่สอดคล้องกับความน่าเชื่อถือระดับองค์กรภาครัฐ:**
   - ใช้สีน้ำเงินเข้ม **GPF Royal Blue (`#0B4F9F`)** คู่กับสีทอง **GPF Amber Gold (`#F2A900`)** บนแถบส่วนหัวสีเข้ม **Dark Charcoal (`#12161F`)** เพื่อสื่อถึงเสถียรภาพทางการเงิน และใช้สีเขียว **Emerald (`#059669`)** เฉพาะจุดที่แสดงความก้าวหน้าและแผนการลงทุนยั่งยืน (`ESG ยั่งยืน`)
2. **การรองรับข้าราชการทุกช่วงวัยด้วย Font-Size Scaler (`ก เล็ก / ก กลาง / ก ใหญ่`):**
   - กำหนดหน่วยวัดขนาดตัวอักษรทั้งระบบด้วย `rem` ที่อ้างอิงจากแอตทริบิวต์ `html[data-font-scale]` (`15px` / `16.5px` / `18.5px`) ช่วยให้ข้าราชการอาวุโสสามารถขยายตัวอักษรให้อ่านชัดเจนโดยโครงสร้างหน้าจอไม่เพี้ยน
3. **การแสดงตัวเลขทางการเงินแบบ `tabular-nums`:**
   - ตัวเลขทุกตำแหน่งใช้ `font-variant-numeric: tabular-nums` ทำให้หลักหน่วยถึงหลักล้านเรียงตรงกันเสมอแม้ขณะเลื่อนแถบปรับค่าแบบเรียลไทม์

---

## 5. ความแตกต่างเชิงกลยุทธ์ระหว่าง Web App และ Mobile App

```mermaid
flowchart LR
    subgraph SHARED["แกนกลางที่ใช้ร่วมกัน 100%"]
        CORE["gpfCalculator.ts + gpfConstants.ts และโครงสร้าง PersonalPlanData"]
    end

    subgraph WEB["LIFE//SHIFT Studio บนเว็บ"]
        W_ROLE["บทบาท: ห้องวิเคราะห์ตัดสินใจเชิงลึก"]
        W_FEAT["จำลองกราฟเต็มจอ วิเคราะห์หนี้สหกรณ์ และพิมพ์ใบสรุป 1 หน้า"]
    end

    subgraph MOBILE["LIFE//SHIFT Pocket บนมือถือ"]
        M_ROLE["บทบาท: ผู้ช่วยติดตามจังหวะสำคัญ"]
        M_FEAT["แจ้งเตือนรอบเลื่อนเงินเดือน เม.ย.-ต.ค. และกดสลับเข้าแอป My GPF"]
    end

    CORE --> WEB
    CORE --> MOBILE
```

การแยกบทบาทชัดเจนทำให้ทั้งสองแพลตฟอร์มเสริมพลังกันโดยไม่ซ้ำซ้อน: ข้าราชการใช้ **Web Platform** เมื่อต้องการวิเคราะห์ตัวเลขรอบด้านบนหน้าจอขนาดใหญ่ และใช้ **Mobile App** เพื่อรับการกระตุ้นเตือนตามจังหวะเวลาสำคัญของระบบราชการ

---

## 6. แผนการดำเนินงานและคู่มือการติดตั้งใช้งาน

### 6.1 แผนการพัฒนาตามลำดับระยะ (Execution Roadmap)

| ระยะ | เป้าหมายหลัก | รายละเอียดการส่งมอบทางเทคนิค |
| :--- | :--- | :--- |
| **ระยะที่ 1 (ปัจจุบัน)** | เปิดใช้งานเว็บแพลตฟอร์มเต็มรูปแบบบน GitHub Pages | ระบบคำนวณครบ 3 พื้นที่ทำงาน, สมัครสมาชิกและเข้าสู่ระบบด้วย SHA-256, เข้ารหัสแผน AES-256-GCM, ศูนย์สิทธิ PDPA (ส่งออก JSON / ลบบัญชี), และ CI/CD อัตโนมัติ |
| **ระยะที่ 2** | เชื่อมต่อระบบฐานข้อมูลคลาวด์เต็มรูปแบบ | เปิดใช้งาน `SupabaseRepository` ร่วมกับตาราง `public.member_plans` และนโยบาย RLS เพื่อให้สมาชิกซิงก์แผนการเงินข้ามคอมพิวเตอร์และมือถือได้ |
| **ระยะที่ 3** | พัฒนาแอปพลิเคชันมือถือ `LIFE//SHIFT Pocket` | นำ `gpfCalculator.ts` และ `gpfConstants.ts` ไปใช้ใน React Native / Expo พร้อมระบบแจ้งเตือนรอบปรับเงินเดือนเมษายนและตุลาคม |
| **ระยะที่ 4** | เชื่อมต่อระบบยืนยันตัวตนและข้อมูลภาครัฐตามสิทธิ์ | เชื่อมต่อ ThaID มาตรฐาน OAuth 2.0 / OpenID Connect และเชื่อมต่อ API ข้อมูลยอดสะสม กบข. แบบอ่านอย่างเดียวภายใต้ความยินยอมของสมาชิก |

### 6.2 ขั้นตอนการตรวจสอบและเผยแพร่สู่ Production

1. **การตรวจสอบคุณภาพอัตโนมัติก่อนส่งมอบ:**
   - รัน `npm test` เพื่อตรวจสอบหน่วยคำนวณทางการเงิน การแฮชรหัสผ่าน SHA-256 การเข้ารหัส AES-256-GCM และสิทธิ PDPA
   - รัน `npm run build` เพื่อตรวจสอบชนิดข้อมูล TypeScript (`tsc -b`) และแยกไฟล์ชุดติดตั้ง (`react`, `icons`, `supabase`, `index`)
2. **การเผยแพร่สู่ GitHub Pages (`docs/` Branch Deployment & `.github/workflows/deploy.yml`):**
   - `npm run build` สร้างชุดไฟล์ Production ลงในโฟลเดอร์ `./docs` (พร้อม `.nojekyll`) ภายใต้พาธ `/GPF-Hackathon/` รองรับทั้งการเผยแพร่โดยตรงจากสาขา `main` (`/docs`) และเวิร์กโฟลว์ GitHub Actions
