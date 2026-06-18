import { describe, expect, it } from "vitest";
import type { BlockAttrReader } from "@agent-native/core/blocks/server";
import {
  evaluateRiskGate,
  riskGateMdx,
  riskGateSchema,
  type RiskGateData,
} from "./risk-gate.config.js";

/** Minimal `BlockAttrReader` over a plain bag (mirrors diff.config.spec.ts). */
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

function roundTrip(data: RiskGateData): RiskGateData {
  const attrs = riskGateMdx.toAttrs(data) as Record<string, unknown>;
  return riskGateMdx.fromAttrs(reader(attrs), "");
}

describe("risk-gate block config", () => {
  it("parses valid gate data", () => {
    const data = {
      kellyFraction: 0.02,
      circuitBreakerTripped: false,
      dailyLossLimitPct: 5,
      hardStopPct: 2,
    };
    expect(riskGateSchema.parse(data)).toMatchObject({ kellyFraction: 0.02 });
  });

  it("rejects a non-number kelly fraction", () => {
    expect(() => riskGateSchema.parse({ kellyFraction: "0.02" })).toThrow();
  });

  it("round-trips through toAttrs/fromAttrs", () => {
    const data: RiskGateData = {
      kellyFraction: 0.03,
      circuitBreakerTripped: true,
      dailyLossLimitPct: 5,
      hardStopPct: 2,
      trailingActivatePct: 0.5,
      minNotionalUsd: 10,
      priceRecheckPct: 0.5,
    };
    expect(roundTrip(data)).toEqual(data);
  });

  it("drops a falsy breaker flag from attributes (self-closing tag stays clean)", () => {
    const attrs = riskGateMdx.toAttrs({
      kellyFraction: 0.01,
      circuitBreakerTripped: false,
    }) as Record<string, unknown>;
    expect(attrs.circuitBreakerTripped).toBeUndefined();
  });
});

describe("risk-gate verdict — quant_v4 invariant (Kelly first, breaker second)", () => {
  it("blocks at Kelly when the fraction is zero", () => {
    const v = evaluateRiskGate({ kellyFraction: 0 });
    expect(v).toMatchObject({ blocked: true, stoppedAt: "kelly" });
  });

  it("blocks at Kelly when the fraction is negative", () => {
    const v = evaluateRiskGate({ kellyFraction: -0.1 });
    expect(v).toMatchObject({ blocked: true, stoppedAt: "kelly" });
  });

  it("a Kelly pass never overrides a tripped breaker", () => {
    const v = evaluateRiskGate({
      kellyFraction: 0.05,
      circuitBreakerTripped: true,
    });
    expect(v).toMatchObject({ blocked: true, stoppedAt: "circuit-breaker" });
  });

  it("checks Kelly BEFORE the breaker (negative Kelly stops at kelly even with a tripped breaker)", () => {
    const v = evaluateRiskGate({
      kellyFraction: -0.01,
      circuitBreakerTripped: true,
    });
    expect(v.stoppedAt).toBe("kelly");
  });

  it("passes only when Kelly is positive and the breaker is clear", () => {
    const v = evaluateRiskGate({
      kellyFraction: 0.02,
      circuitBreakerTripped: false,
    });
    expect(v).toMatchObject({ blocked: false, stoppedAt: "execute" });
  });
});
