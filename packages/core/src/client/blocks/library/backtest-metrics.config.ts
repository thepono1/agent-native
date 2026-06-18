import { z } from "zod";
import type { BlockMdxConfig } from "../types.js";

/**
 * Pure (React-free) part of the `backtest-metrics` block: a scannable card row of
 * strategy performance metrics with explicit pass/fail gates. Built for quant_v4
 * walk-forward output where the headline is significance (DSR / PSR), not raw
 * Sharpe. Each metric carries its own gate so a reviewer sees pass/fail at a
 * glance and plan-version diffs stay meaningful.
 *
 * `metrics` is a single JSON attribute (array of objects), mirroring the table
 * block's JSON-attribute encoding, so the block round-trips as a self-closing
 * `<BacktestMetrics metrics={…} sample inSample />`.
 */

export type BacktestSample = "in-sample" | "out-of-sample";

export interface BacktestMetric {
  /** Metric name, e.g. "WF OOS Sharpe", "DSR". */
  label: string;
  /** Display value as authored, e.g. "1.21", "-8.3%". */
  value: string;
  /** Optional human gate, e.g. "> 1.0". */
  gate?: string;
  /** Explicit pass flag. When omitted the card shows no verdict badge. */
  pass?: boolean;
}

export interface BacktestMetricsData {
  metrics: BacktestMetric[];
  /** Whether these numbers are in-sample or out-of-sample (label honestly). */
  sample?: BacktestSample;
  /** Optional source note, e.g. "walk-forward harness, 2026-06-15". */
  source?: string;
}

const metricSchema = z.object({
  label: z.string().min(1),
  value: z.string(),
  gate: z.string().optional(),
  pass: z.boolean().optional(),
});

export const backtestMetricsSchema = z.object({
  metrics: z.array(metricSchema),
  sample: z.enum(["in-sample", "out-of-sample"]).optional(),
  source: z.string().optional(),
}) as unknown as z.ZodType<BacktestMetricsData>;

export const backtestMetricsMdx: BlockMdxConfig<BacktestMetricsData> = {
  tag: "BacktestMetrics",
  toAttrs: (data) => ({
    metrics: data.metrics,
    sample: data.sample,
    source: data.source,
  }),
  fromAttrs: (attrs) => ({
    metrics: attrs.array<BacktestMetric>("metrics") ?? [],
    sample: parseSample(attrs.string("sample")),
    source: attrs.string("source"),
  }),
};

function parseSample(value: string | undefined): BacktestSample | undefined {
  return value === "in-sample" || value === "out-of-sample" ? value : undefined;
}
