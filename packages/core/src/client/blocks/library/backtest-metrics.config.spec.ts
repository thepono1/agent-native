import { describe, expect, it } from "vitest";
import type { BlockAttrReader } from "@agent-native/core/blocks/server";
import {
  backtestMetricsMdx,
  backtestMetricsSchema,
  type BacktestMetricsData,
} from "./backtest-metrics.config.js";

function reader(attrs: Record<string, unknown>): BlockAttrReader {
  const read = (name: string) => attrs[name];
  return {
    raw: read,
    string: (name) =>
      typeof read(name) === "string" ? (read(name) as string) : undefined,
    number: (name) =>
      typeof read(name) === "number" ? (read(name) as number) : undefined,
    bool: (name) =>
      typeof read(name) === "boolean" ? (read(name) as boolean) : undefined,
    array: <T = unknown>(name: string) =>
      Array.isArray(read(name)) ? (read(name) as T[]) : undefined,
    object: <T = unknown>(name: string) => {
      const value = read(name);
      return value && typeof value === "object" ? (value as T) : undefined;
    },
  };
}

function roundTrip(data: BacktestMetricsData): BacktestMetricsData {
  const attrs = backtestMetricsMdx.toAttrs(data) as Record<string, unknown>;
  return backtestMetricsMdx.fromAttrs(reader(attrs), "");
}

describe("backtest-metrics block config", () => {
  it("parses valid metrics data", () => {
    const data = {
      sample: "out-of-sample" as const,
      metrics: [
        { label: "WF OOS Sharpe", value: "1.21", gate: "> 1.0", pass: true },
        { label: "DSR", value: "0.60", gate: "> 0.5", pass: true },
      ],
    };
    expect(backtestMetricsSchema.parse(data)).toMatchObject({
      sample: "out-of-sample",
    });
  });

  it("rejects an empty metric label", () => {
    expect(() =>
      backtestMetricsSchema.parse({ metrics: [{ label: "", value: "1.0" }] }),
    ).toThrow();
  });

  it("rejects an unknown sample tier", () => {
    expect(() =>
      backtestMetricsSchema.parse({ metrics: [], sample: "live" }),
    ).toThrow();
  });

  it("round-trips metrics, sample, and source", () => {
    const data: BacktestMetricsData = {
      sample: "in-sample",
      source: "walk-forward harness, 2026-06-15",
      metrics: [
        { label: "PSR", value: "0.94", gate: "> 0.90", pass: true },
        { label: "Max Drawdown", value: "-8.3%", gate: "< 15%", pass: true },
      ],
    };
    expect(roundTrip(data)).toEqual(data);
  });

  it("tolerates a node with no metrics attribute (defaults to [])", () => {
    expect(backtestMetricsMdx.fromAttrs(reader({}), "")).toEqual({
      metrics: [],
      sample: undefined,
      source: undefined,
    });
  });
});
