import { useMemo, useState } from 'react';
import type { InputRow, BacktestSummary } from './types';
import {
  createEmptyRow,
  createInitialRows,
  formatPercentage,
  normalizeRows,
  runBacktests,
} from './utils/backtest';

function App() {
  const [rows, setRows] = useState<InputRow[]>(() => createInitialRows());
  const [summary, setSummary] = useState<BacktestSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filledRowCount = useMemo(
    () =>
      rows.filter(
        (row) => row.date.trim() || row.stock.trim() || row.returnInput.trim(),
      ).length,
    [rows],
  );

  function handleRowChange(
    rowId: string,
    field: keyof Omit<InputRow, 'id'>,
    value: string,
  ) {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId ? { ...row, [field]: value } : row,
      ),
    );
  }

  function handleAddRow() {
    setRows((currentRows) => [...currentRows, createEmptyRow(currentRows.length)]);
  }

  function handleRemoveRow(rowId: string) {
    setRows((currentRows) => {
      const nextRows = currentRows.filter((row) => row.id !== rowId);
      return nextRows.length > 0 ? nextRows : [createEmptyRow(0)];
    });
  }

  function handleCalculate() {
    const normalized = normalizeRows(rows);

    if (normalized.errors.length > 0) {
      setError(normalized.errors.join(' '));
      setSummary(null);
      return;
    }

    setError(null);
    setSummary(runBacktests(normalized.rows));
  }

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">Stock Backtest</p>
          <h1>股票回测计算器</h1>
          <p className="hero-text">
            输入日期、股票名称和收益率，系统会按照每日最多两只股票、每只半仓的规则执行
            30 次随机回测，并输出每次累计收益率与平均收益率。
          </p>
        </div>

        <div className="summary-chip">
          <span>Rows Entered</span>
          <strong>{filledRowCount}</strong>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Trade Inputs</h2>
            <p>Return 使用百分比输入，例如 `5.64` 表示 5.64%。</p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Stock</th>
                <th>Return</th>
                <th className="action-column">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <input
                      aria-label={`Date ${row.id}`}
                      type="date"
                      value={row.date}
                      onChange={(event) =>
                        handleRowChange(row.id, 'date', event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`Stock ${row.id}`}
                      type="text"
                      placeholder="e.g. 贵州茅台"
                      value={row.stock}
                      onChange={(event) =>
                        handleRowChange(row.id, 'stock', event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <div className="return-input">
                      <input
                        aria-label={`Return ${row.id}`}
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        placeholder="e.g. 5.64"
                        value={row.returnInput}
                        onChange={(event) =>
                          handleRowChange(row.id, 'returnInput', event.target.value)
                        }
                      />
                      <span>%</span>
                    </div>
                  </td>
                  <td className="row-action-cell">
                    <button
                      className="remove-button"
                      type="button"
                      aria-label={`Remove row ${row.id}`}
                      onClick={() => handleRemoveRow(row.id)}
                    >
                      -
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="actions">
          <button className="ghost-button" type="button" onClick={handleAddRow}>
            +
          </button>
          <button className="primary-button" type="button" onClick={handleCalculate}>
            Calculate
          </button>
        </div>

        {error ? (
          <p className="message error-message" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section className="panel results-panel">
        <div className="panel-header">
          <div>
            <h2>Backtest Results</h2>
            <p>每次结果都使用完整周期复利计算，并已扣除每笔 0.085% 交易成本。</p>
          </div>
          <div className="average-pill">
            <span>Average Return</span>
            <strong>{summary ? formatPercentage(summary.averageReturn) : '--'}</strong>
          </div>
        </div>

        {summary ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Run</th>
                  <th>Cumulative Return</th>
                </tr>
              </thead>
              <tbody>
                {summary.runs.map((run) => (
                  <tr key={run.run}>
                    <td>{run.run}</td>
                    <td>{formatPercentage(run.cumulativeReturn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>填写表格并点击 Calculate 后，这里会显示 30 次回测结果。</p>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
