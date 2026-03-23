import {
  TRADING_COST,
  calculateDailyPortfolioReturn,
  normalizeRows,
  runBacktests,
  runSingleBacktest,
  groupTradesByDate,
} from './backtest';
import type { InputRow, NormalizedTradeRow } from '../types';

function createTrade(
  date: string,
  stock: string,
  adjustedReturn: number,
): NormalizedTradeRow {
  return {
    id: `${date}-${stock}`,
    date,
    stock,
    rawReturn: adjustedReturn + TRADING_COST,
    adjustedReturn,
  };
}

describe('normalizeRows', () => {
  it('converts percentage input into decimal returns and subtracts trading cost', () => {
    const rows: InputRow[] = [
      {
        id: '1',
        date: '2026-03-02',
        stock: '智微智能',
        returnInput: '5.64',
      },
    ];

    const result = normalizeRows(rows);

    expect(result.errors).toEqual([]);
    expect(result.rows[0].rawReturn).toBeCloseTo(0.0564);
    expect(result.rows[0].adjustedReturn).toBeCloseTo(0.0564 - TRADING_COST);
  });
});

describe('calculateDailyPortfolioReturn', () => {
  it('uses half position when only one stock exists on a day', () => {
    const dailyReturn = calculateDailyPortfolioReturn([
      createTrade('2026-03-02', 'A', 0.1),
    ]);

    expect(dailyReturn).toBeCloseTo(0.05);
  });

  it('uses both stocks when exactly two stocks exist on a day', () => {
    const dailyReturn = calculateDailyPortfolioReturn([
      createTrade('2026-03-02', 'A', 0.1),
      createTrade('2026-03-02', 'B', 0.2),
    ]);

    expect(dailyReturn).toBeCloseTo(0.15);
  });

  it('selects only two stocks when more than two exist on a day', () => {
    const trades = [
      createTrade('2026-03-02', 'A', 0.1),
      createTrade('2026-03-02', 'B', 0.2),
      createTrade('2026-03-02', 'C', 0.3),
    ];

    let calls = 0;
    const fakeRandom = () => {
      calls += 1;
      return 0;
    };

    const dailyReturn = calculateDailyPortfolioReturn(trades, fakeRandom);

    expect(calls).toBeGreaterThan(0);
    expect(dailyReturn).toBeCloseTo(0.25);
  });
});

describe('runSingleBacktest', () => {
  it('compounds returns across dates', () => {
    const groupedTrades = groupTradesByDate([
      createTrade('2026-03-02', 'A', 0.1),
      createTrade('2026-03-03', 'B', 0.2),
    ]);

    const cumulativeReturn = runSingleBacktest(groupedTrades);

    expect(cumulativeReturn).toBeCloseTo(0.155);
  });
});

describe('runBacktests', () => {
  it('produces run results and average return', () => {
    const trades = [
      createTrade('2026-03-02', 'A', 0.1),
      createTrade('2026-03-02', 'B', 0.2),
    ];

    const summary = runBacktests(trades, { runCount: 3 });

    expect(summary.runs).toHaveLength(3);
    expect(summary.averageReturn).toBeCloseTo(0.15);
  });
});
