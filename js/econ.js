// Ownership math and number formatting. Pure functions, no DOM.

import { COMPANIES, INDEX_MARKET_CAP } from './data/companies.js';

// Holding for years does two things we can measure without guessing at growth:
// dividends buy more shares, and buybacks shrink the share count under you.
// Both are read from the company's own latest figures and simply repeated.
// A company issuing shares has a negative buyback yield, which dilutes you.
// One year's figures repeated for twenty is only honest inside a band a company
// could actually keep up. Beyond 8% a year, a buyback is a one off (a disposal,
// a merger paid in shares) and extrapolating it invents a 30x stake.
const YIELD_CAP = 0.08;
const clampYield = v => Math.min(YIELD_CAP, Math.max(-YIELD_CAP, v || 0));

export function compoundFactor(company, years) {
  const f = company.financials;
  if (!f || years <= 0) return 1;
  const dividend = Math.max(0, clampYield(f.dividendYield));
  const buyback = clampYield(f.buybackYield);
  return ((1 + dividend) / (1 - buyback)) ** years;
}

// A cap-weighted fund puts dollars * weight into each company, where weight is
// marketCap / INDEX_MARKET_CAP. Your fraction of every company starts as the
// same number: dollars / INDEX_MARKET_CAP. Years of holding move them apart.
export function summarize(company, dollars, years = 0) {
  const start = dollars > 0 ? dollars / INDEX_MARKET_CAP : 0;
  const fraction = start * compoundFactor(company, years);
  const invested = fraction * company.marketCap;
  const f = company.financials;
  const lines = company.lines.map(line => {
    const units = line.perYear * fraction * (line.via ? line.via.stake : 1);
    return { line, units, profit: units * line.profitPerUnit * company.lineScale };
  });
  // Reported earnings where we have them, the hand written lines where we do not
  const profit = f ? fraction * f.netIncome : lines.reduce((sum, l) => sum + l.profit, 0);
  return {
    company, invested, fraction, lines, profit,
    estimated: !f,
    dividends: f ? invested * (f.dividendYield ?? 0) : 0,
    earningsYield: f ? f.netIncome / company.marketCap : null,
  };
}

export const summarizeFund = (dollars, years = 0) => COMPANIES.map(c => summarize(c, dollars, years));

function plural(line) {
  if (line.units) return line.units;
  return line.unit.endsWith('y') ? line.unit.slice(0, -1) + 'ies' : line.unit + 's';
}

export function fmtCount(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 10) return Math.round(n).toLocaleString('en-US');
  return n.toFixed(1);
}

// Tiny stakes produce less than one unit a year, so flip to "1 every N yrs".
export function fmtUnits(line, n) {
  if (n <= 0) return `no ${plural(line)} yet`;
  if (n >= 1) return `${fmtCount(n)} ${n < 1.05 ? line.unit : plural(line)} / yr`;
  return `1 ${line.unit} every ${fmtCount(1 / n)} yrs`;
}

export function fmtMoney(n) {
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e4) return `${sign}$${(a / 1e3).toFixed(1)}K`;
  if (a >= 1) return `${sign}$${a.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return `${sign}${(a * 100).toFixed(a >= 0.01 ? 1 : 3)}¢`;
}

export function fmtProfit(n) {
  return `~${fmtMoney(Math.abs(n))} ${n < 0 ? "loss" : "profit"} / yr`;
}

// Yields are read as percentages, so one decimal is plenty
export function fmtYield(fraction) {
  return (fraction * 100).toFixed(1) + '%';
}

export function fmtPct(fraction) {
  const p = fraction * 100;
  if (p >= 0.01) return p.toFixed(4) + '%';
  if (p >= 0.000001) return p.toFixed(8) + '%';
  return p.toExponential(2) + '%';
}
