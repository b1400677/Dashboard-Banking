# 🏦 ĐDB Bank · Banking / Credit Risk Dashboard

Bộ công cụ phân tích ngân hàng thương mại cổ phần cho công ty giả lập **Ngân hàng TMCP Đông Dương (ĐDB Bank)** — 28 chi nhánh toàn quốc.

> ⚠️ **Dữ liệu giả lập**. Ngân hàng fictional. Schema áp dụng được cho bất kỳ ngân hàng nào có core banking system (T24, Flexcube, Finacle) + CIC integration.

---

## 📦 Files

| File | Vai trò |
|------|---------|
| `dashboard_banking.html` | Dashboard với NPL hero + 6 KPIs + compliance banner + 6 charts + branch scorecard |
| `google_apps_script_banking.gs` | API đọc từ Google Sheets + auto-compute NPL/CASA/NIM |
| `banking_data.xlsx` | 7 sheets star schema |
| `README_BANKING.md` | File này |

---

## 🏢 ĐDB Bank (Ngân hàng TMCP Đông Dương)

| Thông tin | Giá trị |
|-----------|---------|
| Loại hình | Ngân hàng TMCP (Joint Stock Commercial Bank) |
| **Chi nhánh** | **28** (Hội sở + 3 Main Hub + 11 Chi nhánh lớn + 14 nhỏ) |
| **Nhân sự** | ~2,258 |
| **Khách hàng** | **5,000** (Retail/Mass Affluent/Priority/Private Banking/SME) |
| **Loans** | **4,500** khoản · 11.75 nghìn tỷ VND |
| **Deposits** | **8,000** tài khoản · 14.33 nghìn tỷ VND |
| **Products** | 10 (6 loans · 4 deposits) |

### 📈 KPIs hiện tại (Snapshot 31/03/2025)

| KPI | ĐDB Bank | Benchmark / Regulatory | Status |
|-----|----------|------------------------|--------|
| **NPL Ratio** | **2.82%** | SBV max 3% | 🟡 Close to limit |
| **CAR** | **11.5%** | Basel III min 8%, SBV 9% | 🟢 Compliant |
| **CASA Ratio** | **30.0%** | Industry 20-40% | 🟢 Good |
| **NIM** | **3.49%** | VN banks 2.5-4% | 🟢 Good |
| **LDR** | **82.0%** | SBV cap 85% | 🟢 Within cap |
| **CIR** | **42.3%** | Target <45% | 🟢 Good |
| **ROA** | **1.25%** | Good >1.5% | 🟡 Below target |
| **ROE** | **10.9%** | Good >15% | 🟡 Below target |

---

## 🎯 KPIs đặc trưng Banking

### Regulatory KPIs (NHNN · Ngân hàng Nhà nước Việt Nam)

| KPI | Định nghĩa | SBV Regulation |
|-----|-----------|----------------|
| **NPL Ratio** | (Nợ nhóm 3+4+5) / Tổng dư nợ | **Max 3%** |
| **CAR** | Capital Adequacy Ratio = Vốn tự có / RWA | **Min 8% (Basel III), SBV 9%** |
| **LDR** | Loan-to-Deposit Ratio | **Max 85%** (Thông tư 22/2019/TT-NHNN) |
| **LCR** | Liquidity Coverage Ratio | **Min 100%** (Thông tư 08/2020) |

### NPL Classification (theo Thông tư 11/2021/TT-NHNN)

| Nhóm | Tên | Days Past Due | Provision Required |
|------|-----|---------------|-------------------|
| **Nhóm 1** | Standard (Tiêu chuẩn) | 0-10 days | 0% |
| **Nhóm 2** | Watch (Cần chú ý) | 10-90 days | 5% |
| **Nhóm 3** | Substandard (Dưới tiêu chuẩn) | 91-180 days | **20%** (NPL starts) |
| **Nhóm 4** | Doubtful (Nghi ngờ) | 181-360 days | **50%** |
| **Nhóm 5** | Loss (Có khả năng mất vốn) | >360 days | **100%** |

**NPL = Nhóm 3 + Nhóm 4 + Nhóm 5** (Non-Performing Loans)

### Profitability KPIs

| KPI | Công thức | VN Banks Benchmark |
|-----|-----------|---------------------|
| **NIM** | Net Interest Income / Avg Earning Assets | 2.5-4.0% |
| **CIR** | Operating Expenses / Total Income | <45% good |
| **ROA** | Net Profit / Total Assets | >1.5% good |
| **ROE** | Net Profit / Equity | >15% good |
| **CASA** | Current Account Savings Account / Total Deposits | 20-40%, higher = cheaper funding |

---

## 🗄️ Database Schema (Star Schema · 7 sheets)

```
dim_branches (28: Hội sở + Chi nhánh lớn/nhỏ + Phòng giao dịch)
  - region (Bắc/Trung/Nam) · employees · opened_year
                 ↓
dim_products (10: 6 loans + 4 deposits)
  - Loan types: Mortgage · Auto · Business · Unsecured · Credit Card · Corporate
  - Deposit types: CASA · Term (short/long) · CD
                 ↓
dim_customers (5,000)
  - segment (Retail/Mass Affluent/Priority/Private Banking/SME)
  - credit_score (300-850) · is_digital_active
                 ↓
fact_loans (4,500 khoản vay) ← main fact
  - customer_id, branch_id, product_id
  - loan_amount_vnd, outstanding_balance_vnd, interest_rate_pct, tenor_months
  - days_past_due, loan_status (Nhóm 1-5)
  - is_npl (auto derived), is_secured, collateral_value_vnd
                 ↓
fact_deposits (8,000 tài khoản)
  - balance_vnd, interest_rate_pct, tenor_months
  - sub_category (CASA/Term/CD), is_casa
                 ↓
fact_monthly_pl (15 tháng)
  - interest_income · interest_expense · NII
  - fee_income · other_income · total_income
  - opex · provisions · profit_before_tax · tax · net_profit
                 ↓
summary_by_branch (28 rows) — pre-aggregated
  - loans, deposits, CASA, NPL, LDR per branch
```

---

## 🚀 Cách dùng

**Option 1 (standalone)**: Mở `dashboard_banking.html` → chạy ngay.

**Option 2 (Google Sheets sync)**:
1. Upload `banking_data.xlsx` → Google Sheets → Save as Google Sheets
2. Extensions → Apps Script → paste `google_apps_script_banking.gs`
3. Deploy → Web app → Access "Anyone"
4. Dán URL vào dashboard

### 🌟 Apps Script đặc biệt
- **Auto-derive `is_npl`** từ loan_status (Nhóm 3/4/5)
- **Auto-compute NPL/CASA/NIM/LDR/CIR/ROA/ROE** từ raw data
- `auditHighNPLBranches()` — flag chi nhánh NPL >3% → Credit Risk Committee focus
- `stressTestNPL()` — **signature banking function**: NPL +1% / +2% scenario với provision impact
- `computeBankKPIs()` — quick KPI check

---

## 📊 Dashboard — đặc trưng Banking

### 🎯 NPL Hero + 6 Mini KPIs
- **NPL Ratio (64px font)** — hero metric với 3-tier status:
  - 🟢 EXCELLENT (≤2%)
  - 🟡 WITHIN SBV LIMIT (2-3%)
  - 🔴 EXCEEDS SBV 3% LIMIT (>3%)
- 6 mini KPIs: Loans · Deposits · CASA · NIM · CIR · Net Profit

### 🚦 Regulatory Compliance Banner (5 cards · signature feature)
Traffic light cho 5 regulatory metrics:
- **CAR** (Basel III min 8%, SBV 9%)
- **LDR** (SBV cap 85%)
- **NPL** (SBV max 3%)
- **ROA** (>1.5% benchmark)
- **ROE** (>15% benchmark)

### 6 Charts

1. **P&L Trend theo tháng** (bar + line combo) — NII · Fee · Net Profit 15 tháng
2. **🔥 NPL Ladder (Nhóm 1-5)** — **Signature visual banking**: horizontal bar cho từng nhóm nợ theo SBV, color-coded từ xanh (Nhóm 1) đến đen (Nhóm 5)
3. **Loan portfolio theo sản phẩm** (bar + line) — Outstanding + NPL rate per product (unsecured loans thường có NPL cao nhất)
4. **Deposit mix doughnut** — CASA vs Term vs CD
5. **NPL theo customer segment** (horizontal bar + NPL line) — Retail thường NPL cao, Private Banking thấp nhất
6. **Credit score × NPL stacked bar** — risk concentration: score 500-620 là NPL zone

### 📋 Branch Performance Scorecard (28 chi nhánh)
Mỗi chi nhánh với color-coded badges:
- Chi nhánh + type + employees
- Region pill
- Customers · Loans (tỷ) · Deposits (tỷ)
- **LDR** (green ≤85% / red >85%)
- **CASA %** (green ≥25% / yellow 15-25% / red <15%)
- **NPL %** (green ≤2% / yellow ≤3% / red >3%)

### 3 Filters
Region · Branch type · Product type

---

## 🎯 Use cases thực tế ngân hàng

### 1. Daily Risk Committee Review
- **NPL hero** at a glance — gần 3% limit?
- Regulatory banner — tất cả compliant?
- Branch scorecard → flag chi nhánh bad

### 2. Monthly ALCO Meeting (Asset-Liability Committee)
- LDR trend → liquidity positioning
- CASA ratio → funding cost optimization
- NIM breakdown → pricing strategy

### 3. Quarterly Board Review
- P&L trend → revenue growth
- ROE/ROA → shareholder returns
- Regulatory compliance → audit readiness

### 4. Credit Risk Management
- `auditHighNPLBranches()` → target branches
- NPL by product → unsecured loans usually highest
- Credit score × NPL → tightening score threshold?

### 5. Stress Testing (SBV requirement)
- `stressTestNPL()` → +1%/+2% scenarios
- Provision impact calculation
- Capital buffer adequacy

### 6. Commercial Strategy
- Low CASA branches → promote current accounts
- High NPL products → reduce exposure
- Private Banking growth → expand advisory

---

## 📈 Benchmarks VN Banking Industry

| Metric | Top banks (Vietcombank/MB) | ĐDB Bank |
|--------|---------------------------|----------|
| **NPL** | 0.9-1.5% | **2.82%** 🟡 |
| **CAR** | 10-12% | **11.5%** 🟢 |
| **CASA** | 30-55% (MB, TCB leading) | **30.0%** 🟢 |
| **NIM** | 3.0-4.5% | **3.49%** 🟢 |
| **LDR** | 75-85% | **82.0%** 🟢 |
| **CIR** | 35-42% | **42.3%** 🟢 |
| **ROA** | 1.5-2.5% | **1.25%** 🟡 |
| **ROE** | 18-22% | **10.9%** 🟡 |

**Positioning**: ĐDB Bank ở nhóm bank trung bình VN — các ratio regulatory đều compliant, nhưng profitability (ROA/ROE) và NPL cần cải thiện để đạt top-tier.

---

## ⚠️ Tích hợp thực tế

### Core Banking Systems phổ biến VN
- **Temenos T24** (VCB, Techcombank, VIB)
- **Oracle Flexcube** (MB, OCB)
- **Infosys Finacle** (Agribank, VietinBank)
- **FPT.Bank** (domestic vendor)

### Data Integration
1. **Core banking** → daily GL/loan/deposit data
2. **CIC** (Credit Information Center) → external credit scores
3. **LOS** (Loan Origination System) → new loans
4. **CRM** → customer data, digital activity
5. **Risk engine** → NPL classification theo Thông tư 11/2021
6. Export → Google Sheets / API → dashboard

### Compliance & Regulatory
- **Thông tư 11/2021/TT-NHNN** — Phân loại tài sản có
- **Thông tư 22/2019/TT-NHNN** — LDR 85% cap
- **Thông tư 41/2016/TT-NHNN** — Basel II (CAR 8%)
- **Basel III transition** — Effective 2023 for VN
- **IFRS 9** — Expected Credit Loss (ECL) model

### Privacy Considerations
- **Luật Bảo vệ dữ liệu cá nhân 2023** — PII protection
- Dashboard **không hiển thị customer_name** (dùng customer_id)
- Encryption at rest/transit required
- Role-based access (CEO vs Risk Manager vs Branch Head)

---

## 💡 Insights từ dashboard

- **🟡 NPL 2.82% — gần limit 3%**: Credit Risk Committee cần focus, specifically Unsecured Loans (thường NPL highest)
- **🟢 CASA 30%** — tương đương MB Bank, funding cost thấp
- **🟡 ROE 10.9%** — dưới benchmark 15%, NIM tăng + OpEx giảm là 2 lever chính
- **🟢 LDR 82%** trong limit 85%, có room to grow lending
- Retail segment có NPL rate cao nhất → tighten credit policy cho score <620

---

**Tóm lại**: Dashboard Banking đầy đủ theo chuẩn SBV + Basel III với **NPL Ratio** làm hero KPI, **NPL Ladder Nhóm 1-5** là signature visual, regulatory compliance banner 5-tier traffic light, 6 charts cover toàn bộ portfolio (loan/deposit/segment/score/P&L), branch scorecard 28 chi nhánh. Data theo benchmark VN banks trung bình (NPL 2.82% close to limit, CASA 30% good, ROE 10.9% below target). Apps Script có `auditHighNPLBranches` + `stressTestNPL` là 2 function signature cho Credit Risk Committee — thứ mà các NH thật dùng hàng tháng.
