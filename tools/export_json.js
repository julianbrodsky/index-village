// Writes data/companies.json: the same company data the web game builds at
// runtime, in a form the iOS app can decode from its bundle.
// Run from the repo root: node tools/export_json.js
import { writeFileSync, mkdirSync } from 'node:fs';
import { COMPANIES, INDEX_MARKET_CAP } from '../js/data/companies.js';
import { AS_OF } from '../js/data/sp500.js';

const out = {
  asOf: AS_OF,
  indexMarketCap: INDEX_MARKET_CAP,
  companies: COMPANIES.map(c => ({
    ticker: c.ticker, name: c.name, sector: c.sector, marketCap: c.marketCap, color: c.color,
    lineScale: c.lineScale,
    netIncome: c.financials?.netIncome ?? null,
    dividendYield: c.financials?.dividendYield ?? null,
    buybackYield: c.financials?.buybackYield ?? null,
    lines: c.lines.map(l => ({
      name: l.name, unit: l.unit, units: l.units ?? null, perYear: l.perYear,
      profitPerUnit: l.profitPerUnit, sprite: l.sprite, tint: l.tint ?? null,
      viaName: l.via?.name ?? null, viaStake: l.via?.stake ?? null,
    })),
  })),
};
mkdirSync('data', { recursive: true });
writeFileSync('data/companies.json', JSON.stringify(out));
console.log(out.companies.length, 'companies,', out.companies.reduce((n, c) => n + c.lines.length, 0), 'lines');
