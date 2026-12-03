// The books: every mark in and out, by day and by moon, kept by line (sales by ware, exports, wages,
// upkeep, dues, flood repairs, spoilage, building) and by building. The Moon Ledger, the profit screen,
// is read from here.

import { WARE_IDS } from '../data/goods.js';

export const COST_LINES = ['wages', 'upkeep', 'dues', 'flood', 'spoil', 'build', 'fines'];

function blankBook() {
  const sales = {};
  for (const w of WARE_IDS) sales[w] = 0;
  return {
    sales,
    units: { ...sales },
    exports: 0,
    windfall: 0,
    wages: 0,
    upkeep: 0,
    dues: 0,
    flood: 0,
    spoil: 0,
    build: 0,
    fines: 0,
    byBuilding: {},
    customers: 0,
    turnedAway: 0,
  };
}

export function createLedger() {
  return { today: blankBook(), moon: blankBook(), days: [], moons: [], lines: [] };
}

/** Income of a book: counter sales, exports and windfalls. */
export function incomeOf(book) {
  let sum = book.exports + book.windfall;
  for (const w of WARE_IDS) sum += book.sales[w];
  return sum;
}

/** Running costs of a book (building spend is capital, counted apart). */
export function runningCostOf(book) {
  return book.wages + book.upkeep + book.dues + book.flood + book.fines;
}

/** Profit of a book: income less running costs. Spoilage is lost stock, shown but already out of the stores. */
export function profitOf(book) {
  return incomeOf(book) - runningCostOf(book);
}

/** Book an amount on a line of both today's and the moon's books; `who` credits a building. */
export function book(ledger, line, amount, who = null, ware = null) {
  for (const b of [ledger.today, ledger.moon]) {
    if (line === 'sale') {
      b.sales[ware] += amount;
      b.units[ware] += 1;
    } else b[line] += amount;
    if (who !== null) b.byBuilding[who] = (b.byBuilding[who] ?? 0) + amount;
  }
}

/** Write a line in the running journal the ledger panel scrolls (newest first, 40 kept). */
export function journal(ledger, stamp, text, amount = null) {
  ledger.lines.unshift({ stamp, text, amount });
  if (ledger.lines.length > 40) ledger.lines.length = 40;
}

/** Close the day: keep its summary row and start a fresh book. */
export function closeDay(ledger, row) {
  const t = ledger.today;
  ledger.days.push({ ...row, income: incomeOf(t), cost: runningCostOf(t), profit: profitOf(t), sales: { ...t.sales }, customers: t.customers, flood: t.flood });
  ledger.today = blankBook();
}

/** Close the moon: freeze its book as the Moon Ledger report and start the next. */
export function closeMoon(ledger, report) {
  ledger.moons.push({ ...report, book: ledger.moon });
  ledger.moon = blankBook();
}
