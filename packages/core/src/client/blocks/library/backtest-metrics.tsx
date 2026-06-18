import { defineBlock } from "../types.js";
import type { BlockReadProps } from "../types.js";
import {
  backtestMetricsMdx,
  backtestMetricsSchema,
  type BacktestMetricsData,
} from "./backtest-metrics.config.js";

/**
 * `backtest-metrics` block — a row of metric cards with explicit pass/fail gates
 * for strategy walk-forward output. Renders the sample tier (in/out-of-sample)
 * prominently so significance is never implied, and each card shows its gate and
 * a pass/fail badge driven by the `pass` flag. App-neutral `an-block` classes +
 * `--wf-*` tokens keep it themed in any host.
 */
export function BacktestMetricsBlock({
  data,
  blockId,
  title,
}: BlockReadProps<BacktestMetricsData>) {
  return (
    <section
      className="an-block an-backtest-metrics plan-block plan-backtest-metrics"
      data-block-id={blockId}
      data-sample={data.sample}
    >
      {title && <div className="an-block-label plan-block-label">{title}</div>}
      {data.sample && (
        <div
          className="an-backtest-sample"
          style={{
            fontSize: "0.75em",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            color: "var(--wf-muted)",
            marginBottom: "0.5rem",
          }}
        >
          {data.sample === "out-of-sample" ? "Out-of-sample" : "In-sample"}
        </div>
      )}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: "0.6rem",
        }}
      >
        {data.metrics.map((m, i) => (
          <div
            key={`${m.label}-${i}`}
            className="diagram-card an-backtest-card"
            data-pass={m.pass}
            style={{
              padding: "0.6rem 0.7rem",
              border: "1px solid var(--wf-border)",
              borderRadius: "8px",
              background: "var(--wf-surface)",
            }}
          >
            <div
              style={{
                fontSize: "0.78em",
                color: "var(--wf-muted)",
                marginBottom: "0.2rem",
              }}
            >
              {m.label}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: "0.4rem",
              }}
            >
              <span style={{ fontWeight: 600, fontSize: "1.1em" }}>
                {m.value}
              </span>
              {m.pass != null && (
                <span
                  aria-label={m.pass ? "pass" : "fail"}
                  style={{ fontSize: "0.9em" }}
                >
                  {m.pass ? "✅" : "❌"}
                </span>
              )}
            </div>
            {m.gate && (
              <div
                style={{
                  fontSize: "0.72em",
                  color: "var(--wf-muted)",
                  marginTop: "0.2rem",
                }}
              >
                gate {m.gate}
              </div>
            )}
          </div>
        ))}
      </div>
      {data.source && (
        <div
          style={{
            fontSize: "0.72em",
            color: "var(--wf-muted)",
            marginTop: "0.5rem",
          }}
        >
          {data.source}
        </div>
      )}
    </section>
  );
}

/** Full client spec for the `backtest-metrics` block (schema + MDX + Read). */
export const backtestMetricsBlock = defineBlock<BacktestMetricsData>({
  type: "backtest-metrics",
  schema: backtestMetricsSchema,
  mdx: backtestMetricsMdx,
  Read: BacktestMetricsBlock,
  placement: ["block"],
  editSurface: "panel",
  label: "Backtest metrics",
  description:
    "A scannable card row of strategy performance metrics (Sharpe / DSR / PSR / drawdown) with explicit per-metric pass/fail gates and an in-sample / out-of-sample tier label, for honest backtest reporting.",
  empty: () => ({
    sample: "out-of-sample",
    metrics: [
      { label: "WF OOS Sharpe", value: "1.21", gate: "> 1.0", pass: true },
      { label: "DSR (deflated)", value: "0.60", gate: "> 0.5", pass: true },
      { label: "Max Drawdown", value: "-8.3%", gate: "< 15%", pass: true },
    ],
  }),
});
