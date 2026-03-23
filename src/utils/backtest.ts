import type {
  BacktestRunResult,
  BacktestSummary,
  InputRow,
  NormalizedTradeRow,
} from '../types';

export const TRADING_COST = 0.00085;
export const DEFAULT_RUN_COUNT = 30;

interface BacktestOptions {
  runCount?: number;
  getRandomInt?: (maxExclusive: number) => number;
}

export function createEmptyRow(index: number): InputRow {
  return {
    id: `row-${Date.now()}-${index}-${crypto.randomUUID()}`,
    date: '',
    stock: '',
    returnInput: '',
  };
}

export function createInitialRows(count = 3): InputRow[] {
  return Array.from({ length: count }, (_, index) => createEmptyRow(index));
}

export function normalizeRows(rows: InputRow[]): {
  rows: NormalizedTradeRow[];
  errors: string[];
} {
  const normalizedRows: NormalizedTradeRow[] = [];
  const errors: string[] = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 1;
    const stock = row.stock.trim();
    const returnInput = row.returnInput.trim();

    if (!row.date && !stock && !returnInput) {
      return;
    }

    if (!row.date) {
      errors.push(`Row ${rowNumber}: Date is required.`);
    }

    if (!stock) {
      errors.push(`Row ${rowNumber}: Stock is required.`);
    }

    if (!returnInput) {
      errors.push(`Row ${rowNumber}: Return is required.`);
    }

    if (!row.date || !stock || !returnInput) {
      return;
    }

    const parsedReturn = Number(returnInput);

    if (Number.isNaN(parsedReturn)) {
      errors.push(`Row ${rowNumber}: Return must be a valid number.`);
      return;
    }

    const rawReturn = parsedReturn / 100;

    normalizedRows.push({
      id: row.id,
      date: row.date,
      stock,
      rawReturn,
      adjustedReturn: rawReturn - TRADING_COST,
    });
  });

  if (normalizedRows.length === 0 && errors.length === 0) {
    errors.push('Please enter at least one valid trade row before calculating.');
  }

  return { rows: normalizedRows, errors };
}

export function groupTradesByDate(
  rows: NormalizedTradeRow[],
): Array<[string, NormalizedTradeRow[]]> {
  const grouped = new Map<string, NormalizedTradeRow[]>();

  rows
    .slice()
    .sort((left, right) => left.date.localeCompare(right.date))
    .forEach((row) => {
      const existing = grouped.get(row.date) ?? [];
      existing.push(row);
      grouped.set(row.date, existing);
    });

  return Array.from(grouped.entries());
}

function getCryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) {
    return 0;
  }

  if (typeof globalThis.crypto?.getRandomValues !== 'function') {
    return Math.floor(Math.random() * maxExclusive);
  }

  const array = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;

  while (true) {
    globalThis.crypto.getRandomValues(array);
    const value = array[0];

    if (value < limit) {
      return value % maxExclusive;
    }
  }
}

function pickRandomTrades(
  trades: NormalizedTradeRow[],
  getRandomInt: (maxExclusive: number) => number,
): NormalizedTradeRow[] {
  if (trades.length <= 2) {
    return trades;
  }

  const pool = trades.slice();

  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = getRandomInt(index + 1);
    const current = pool[index];
    pool[index] = pool[swapIndex];
    pool[swapIndex] = current;
  }

  return pool.slice(0, 2);
}

export function calculateDailyPortfolioReturn(
  trades: NormalizedTradeRow[],
  getRandomInt: (maxExclusive: number) => number = getCryptoRandomInt,
): number {
  if (trades.length === 0) {
    return 0;
  }

  const selectedTrades = pickRandomTrades(trades, getRandomInt);

  if (selectedTrades.length === 1) {
    return selectedTrades[0].adjustedReturn * 0.5;
  }

  return selectedTrades.reduce(
    (total, trade) => total + trade.adjustedReturn * 0.5,
    0,
  );
}

export function runSingleBacktest(
  groupedTrades: Array<[string, NormalizedTradeRow[]]>,
  getRandomInt: (maxExclusive: number) => number = getCryptoRandomInt,
): number {
  return groupedTrades.reduce((capital, [, trades]) => {
    const dailyReturn = calculateDailyPortfolioReturn(trades, getRandomInt);
    return capital * (1 + dailyReturn);
  }, 1) - 1;
}

export function runBacktests(
  rows: NormalizedTradeRow[],
  options: BacktestOptions = {},
): BacktestSummary {
  const runCount = options.runCount ?? DEFAULT_RUN_COUNT;
  const getRandomInt = options.getRandomInt ?? getCryptoRandomInt;
  const groupedTrades = groupTradesByDate(rows);

  const runs: BacktestRunResult[] = Array.from({ length: runCount }, (_, index) => ({
    run: index + 1,
    cumulativeReturn: runSingleBacktest(groupedTrades, getRandomInt),
  }));

  const averageReturn =
    runs.reduce((sum, run) => sum + run.cumulativeReturn, 0) / runs.length;

  return { runs, averageReturn };
}

export function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}
