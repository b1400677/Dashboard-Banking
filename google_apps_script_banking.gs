/**
 * ============================================================
 *  ĐDB BANK · BANKING DASHBOARD – Apps Script Web API
 * ============================================================
 *
 *  SHEETS MONG ĐỢI (đúng 7 sheet):
 *   1. dim_branches
 *   2. dim_products
 *   3. dim_customers
 *   4. fact_loans
 *   5. fact_deposits
 *   6. fact_monthly_pl
 *   7. summary_by_branch
 *
 *  Xem README_BANKING.md
 *  ============================================================
 */

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    const branches = readSheet(ss, 'dim_branches');
    const products = readSheet(ss, 'dim_products');
    const customers = readSheet(ss, 'dim_customers');
    const loans = readSheet(ss, 'fact_loans');
    const deposits = readSheet(ss, 'fact_deposits');
    const monthlyPl = readSheet(ss, 'fact_monthly_pl');
    const summary = readSheet(ss, 'summary_by_branch');

    // Auto-derive disbursement_month, is_npl, is_casa
    loans.forEach(l => {
      if (l.disbursement_date && typeof l.disbursement_date === 'string' && l.disbursement_date.length >= 7) {
        l.disbursement_month = l.disbursement_date.substring(0, 7);
      }
      const status = String(l.loan_status || '');
      l.is_npl = status.includes('Nhóm 3') || status.includes('Nhóm 4') || status.includes('Nhóm 5');
    });
    deposits.forEach(d => {
      if (d.open_date && typeof d.open_date === 'string' && d.open_date.length >= 7) {
        d.open_month = d.open_date.substring(0, 7);
      }
      d.is_casa = String(d.sub_category || '') === 'CASA';
    });

    // Aggregates
    const loansByStatus = aggregateBy(loans, ['loan_status'], {
      count: 'count', amount: r => r.outstanding_balance_vnd
    });

    const loansByProduct = aggregateBy(loans, ['sub_category'], {
      count: 'count', amount: r => r.outstanding_balance_vnd,
      avg_rate: r => r.interest_rate_pct, npl_count: r => r.is_npl ? 1 : 0
    });
    loansByProduct.forEach(p => {
      const nplAmount = loans.filter(l => l.sub_category === p.sub_category && l.is_npl)
        .reduce((s,l) => s + Number(l.outstanding_balance_vnd), 0);
      p.npl_amount = nplAmount;
      p.npl_rate_pct = Math.round(nplAmount / p.amount * 10000) / 100;
      p.avg_rate = Math.round(p.avg_rate * 100) / 100;
    });

    const loansBySegment = aggregateBy(loans, ['customer_segment'], {
      count: 'count', amount: r => r.outstanding_balance_vnd, npl_count: r => r.is_npl ? 1 : 0
    });
    loansBySegment.forEach(s => {
      const nplAmount = loans.filter(l => l.customer_segment === s.customer_segment && l.is_npl)
        .reduce((ss,l) => ss + Number(l.outstanding_balance_vnd), 0);
      s.npl_amount = nplAmount;
      s.npl_rate_pct = Math.round(nplAmount / s.amount * 10000) / 100;
    });

    const depositsByType = aggregateBy(deposits, ['sub_category'], {
      count: 'count', amount: r => r.balance_vnd, avg_rate: r => r.interest_rate_pct
    });
    depositsByType.forEach(d => d.avg_rate = Math.round(d.avg_rate * 100) / 100);

    // Credit score bands
    const scoreDist = [];
    const bands = [
      {min: 0, max: 549, label: 'Poor (<550)'},
      {min: 550, max: 619, label: 'Fair (550-620)'},
      {min: 620, max: 679, label: 'Good (620-680)'},
      {min: 680, max: 719, label: 'Very Good (680-720)'},
      {min: 720, max: 999, label: 'Excellent (720+)'}
    ];
    bands.forEach(b => {
      [false, true].forEach(isNpl => {
        const count = loans.filter(l => {
          const score = Number(l.credit_score);
          return score >= b.min && score <= b.max && l.is_npl === isNpl;
        }).length;
        if (count > 0) scoreDist.push({ score_band: b.label, is_npl: isNpl, count });
      });
    });

    const disbTrend = aggregateBy(loans, ['disbursement_month'], {
      count: 'count', amount: r => r.loan_amount_vnd
    }).sort((a,b) => String(a.disbursement_month).localeCompare(String(b.disbursement_month)));

    // Hospital-wide KPIs
    const totalLoan = loans.reduce((s,l) => s + Number(l.outstanding_balance_vnd), 0);
    const totalDeposit = deposits.reduce((s,d) => s + Number(d.balance_vnd), 0);
    const nplAmount = loans.filter(l => l.is_npl).reduce((s,l) => s + Number(l.outstanding_balance_vnd), 0);
    const casaAmount = deposits.filter(d => d.is_casa).reduce((s,d) => s + Number(d.balance_vnd), 0);
    const totalNetProfit = monthlyPl.reduce((s,m) => s + Number(m.net_profit_vnd), 0);
    const totalIncome = monthlyPl.reduce((s,m) => s + Number(m.total_income_vnd), 0);
    const totalOpex = monthlyPl.reduce((s,m) => s + Number(m.opex_vnd), 0);
    const totalNii = monthlyPl.reduce((s,m) => s + Number(m.nii_vnd), 0);
    const numMonths = monthlyPl.length || 15;
    const totalAssets = totalLoan * 1.3;
    const equity = totalAssets * 0.115;

    const bankKpis = {
      total_customers: customers.length,
      total_branches: branches.length,
      total_loans_vnd: totalLoan,
      total_deposits_vnd: totalDeposit,
      npl_amount_vnd: nplAmount,
      npl_rate_pct: Math.round(nplAmount / totalLoan * 10000) / 100,
      casa_amount_vnd: casaAmount,
      casa_ratio_pct: Math.round(casaAmount / totalDeposit * 1000) / 10,
      ldr_pct: Math.round(totalLoan / totalDeposit * 1000) / 10,
      nim_pct: Math.round((totalNii / numMonths) * 12 / totalLoan * 10000) / 100,
      cir_pct: Math.round(totalOpex / totalIncome * 1000) / 10,
      car_pct: 11.5,
      roa_pct: Math.round((totalNetProfit / numMonths * 12) / totalAssets * 10000) / 100,
      roe_pct: Math.round((totalNetProfit / numMonths * 12) / equity * 1000) / 10,
      total_net_profit_vnd: totalNetProfit,
      total_income_vnd: totalIncome,
    };

    const payload = {
      dim_branches: branches,
      dim_products: products,
      bank_kpis: bankKpis,
      loans_by_status: loansByStatus,
      loans_by_product: loansByProduct,
      loans_by_segment: loansBySegment,
      deposits_by_type: depositsByType,
      score_distribution: scoreDist,
      disbursement_trend: disbTrend,
      monthly_pl: monthlyPl,
      summary_by_branch: summary,
      meta: {
        source: 'google_sheets_live',
        bank: 'Ngân hàng TMCP Đông Dương',
        snapshot_date: new Date().toISOString().substring(0, 10),
        total_loans: loans.length,
        total_deposits: deposits.length,
      }
    };

    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      error: true, message: err.message, stack: err.stack
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function readSheet(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) throw new Error('Không tìm thấy sheet: "' + sheetName + '"');
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(h => String(h).trim());
  return values.slice(1).map(row => {
    const obj = {};
    headers.forEach((key, idx) => {
      let v = row[idx];
      if (v instanceof Date) v = Utilities.formatDate(v, 'UTC', 'yyyy-MM-dd');
      if (v === null || v === undefined) v = '';
      obj[key] = v;
    });
    return obj;
  });
}

function aggregateBy(rows, groupCols, metrics) {
  const agg = {};
  rows.forEach(r => {
    const key = groupCols.map(c => r[c]).join('|');
    if (!agg[key]) {
      agg[key] = {};
      groupCols.forEach(c => agg[key][c] = r[c]);
      Object.keys(metrics).forEach(m => agg[key][m] = []);
    }
    Object.keys(metrics).forEach(m => {
      const fn = metrics[m];
      if (fn === 'count') agg[key][m].push(1);
      else agg[key][m].push(Number(fn(r)) || 0);
    });
  });
  return Object.values(agg).map(obj => {
    const result = {};
    groupCols.forEach(c => result[c] = obj[c]);
    Object.keys(metrics).forEach(m => {
      if (metrics[m] === 'count') result[m] = obj[m].length;
      else if (m.startsWith('avg_')) result[m] = obj[m].reduce((a,b)=>a+b,0) / obj[m].length;
      else result[m] = obj[m].reduce((a,b)=>a+b,0);
    });
    return result;
  });
}

function testReadData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ['dim_branches','dim_products','dim_customers','fact_loans','fact_deposits','fact_monthly_pl','summary_by_branch'].forEach(name => {
    try { Logger.log('✓ ' + name + ': ' + readSheet(ss, name).length + ' rows'); }
    catch (err) { Logger.log('✗ ' + name + ': ' + err.message); }
  });
}

/**
 * Flag branches with high NPL - for Credit Risk Committee
 */
function auditHighNPLBranches() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const summary = readSheet(ss, 'summary_by_branch');
  Logger.log('=== CHI NHÁNH NPL > 3% (SBV LIMIT) ===');
  summary
    .filter(b => Number(b.npl_rate_pct) > 3)
    .sort((a,b) => Number(b.npl_rate_pct) - Number(a.npl_rate_pct))
    .forEach(b => {
      Logger.log(b.branch_name + ' (' + b.region + ') · NPL ' + b.npl_rate_pct + '% · Dư nợ ' + Math.round(b.total_loans_vnd/1e9) + ' tỷ · ' + b.npl_count + ' khoản nợ xấu');
    });
}

function computeBankKPIs() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const loans = readSheet(ss, 'fact_loans');
  const deposits = readSheet(ss, 'fact_deposits');
  const monthlyPl = readSheet(ss, 'fact_monthly_pl');

  loans.forEach(l => {
    const s = String(l.loan_status || '');
    l.is_npl = s.includes('Nhóm 3') || s.includes('Nhóm 4') || s.includes('Nhóm 5');
  });

  const totalLoan = loans.reduce((s,l) => s + Number(l.outstanding_balance_vnd), 0);
  const totalDeposit = deposits.reduce((s,d) => s + Number(d.balance_vnd), 0);
  const nplAmount = loans.filter(l => l.is_npl).reduce((s,l) => s + Number(l.outstanding_balance_vnd), 0);
  const casa = deposits.filter(d => String(d.sub_category) === 'CASA').reduce((s,d) => s + Number(d.balance_vnd), 0);
  const totalNii = monthlyPl.reduce((s,m) => s + Number(m.nii_vnd), 0);

  Logger.log('=== BANK KPIs ===');
  Logger.log('NPL: ' + (nplAmount/totalLoan*100).toFixed(2) + '% (SBV max 3%)');
  Logger.log('CASA: ' + (casa/totalDeposit*100).toFixed(1) + '% (benchmark 20-40%)');
  Logger.log('LDR: ' + (totalLoan/totalDeposit*100).toFixed(1) + '% (SBV cap 85%)');
  Logger.log('NIM: ' + ((totalNii / monthlyPl.length) * 12 / totalLoan * 100).toFixed(2) + '%');
}

/**
 * Stress test simulation - NPL +1% scenario
 */
function stressTestNPL() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const loans = readSheet(ss, 'fact_loans');
  loans.forEach(l => {
    const s = String(l.loan_status || '');
    l.is_npl = s.includes('Nhóm 3') || s.includes('Nhóm 4') || s.includes('Nhóm 5');
  });
  const totalLoan = loans.reduce((s,l) => s + Number(l.outstanding_balance_vnd), 0);
  const currentNpl = loans.filter(l => l.is_npl).reduce((s,l) => s + Number(l.outstanding_balance_vnd), 0);
  const currentRate = currentNpl / totalLoan * 100;

  Logger.log('=== NPL STRESS TEST ===');
  Logger.log('Current NPL: ' + currentRate.toFixed(2) + '% = ' + (currentNpl/1e9).toFixed(1) + ' tỷ');
  Logger.log('Provision 30%: ' + (currentNpl * 0.30 / 1e9).toFixed(1) + ' tỷ');
  Logger.log('+1% scenario: ' + (currentRate + 1).toFixed(2) + '% = ' + ((currentNpl + totalLoan * 0.01)/1e9).toFixed(1) + ' tỷ');
  Logger.log('+2% scenario: ' + (currentRate + 2).toFixed(2) + '% = ' + ((currentNpl + totalLoan * 0.02)/1e9).toFixed(1) + ' tỷ');
  Logger.log('Additional provisions needed (+1%): ' + (totalLoan * 0.01 * 0.30 / 1e9).toFixed(1) + ' tỷ');
}
