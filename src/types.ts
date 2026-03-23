export interface InputRow {
  id: string;
  date: string;
  stock: string;
  returnInput: string;
}

export interface NormalizedTradeRow {
  id: string;
  date: string;
  stock: string;
  rawReturn: number;
  adjustedReturn: number;
}

export interface BacktestRunResult {
  run: number;
  cumulativeReturn: number;
}

export interface BacktestSummary {
  runs: BacktestRunResult[];
  averageReturn: number;
}
