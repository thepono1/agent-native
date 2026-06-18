import { z } from "zod";
import type { BlockMdxConfig } from "../types.js";

/**
 * Pure (React-free) part of the `risk-gate` block: a trading order-sizing gate
 * that renders the fixed quant_v4 control sequence — Kelly (per-trade) → circuit
 * breaker (per-session) → execute. The block computes the gate verdict from its
 * own data so the rendered surface can never disagree with the numbers: a
 * non-positive Kelly fraction or a tripped breaker BLOCKS, and a Kelly pass never
 * overrides a tripped breaker.
 *
 * Lives in core so the plan server registry (`plan-block-registry.ts`) and the
 * client spec (`risk-gate.tsx`) share one definition. All fields are scalar MDX
 * attributes (no children), so the block round-trips as a self-closing
 * `<RiskGate … />`.
 */

export interface RiskGateData {
  /** Fractional Kelly for this trade (0–1). `<= 0` ⇒ zero allocation. */
  kellyFraction: number;
  /** Per-session circuit breaker state. `true` ⇒ all trades paused. */
  circuitBreakerTripped?: boolean;
  /** Daily loss limit as a percent of capital (global stop trigger). */
  dailyLossLimitPct?: number;
  /** Hard stop maximum as a percent (quant_v4 invariant: max 2). */
  hardStopPct?: number;
  /** Trailing-stop activation as a percent (quant_v4 invariant: +0.5). */
  trailingActivatePct?: number;
  /** Minimum notional in USD for the venue ($10 on Hyperliquid). */
  minNotionalUsd?: number;
  /** Price re-check tolerance vs signal price, percent (invariant: 0.5). */
  priceRecheckPct?: number;
}

export const riskGateSchema = z.object({
  kellyFraction: z.number(),
  circuitBreakerTripped: z.boolean().optional(),
  dailyLossLimitPct: z.number().positive().optional(),
  hardStopPct: z.number().positive().optional(),
  trailingActivatePct: z.number().positive().optional(),
  minNotionalUsd: z.number().positive().optional(),
  priceRecheckPct: z.number().positive().optional(),
}) as unknown as z.ZodType<RiskGateData>;

/**
 * The gate verdict, derived purely from data. Kelly is checked FIRST: a
 * non-positive fraction skips the trade without consulting the breaker. The
 * breaker is checked SECOND and is global — a Kelly pass cannot override it.
 * Shared by the renderer and the tests so the invariant has one home.
 */
export type RiskGateStage = "kelly" | "circuit-breaker" | "execute";

export interface RiskGateVerdict {
  blocked: boolean;
  /** The first stage that blocks, or "execute" when both pass. */
  stoppedAt: RiskGateStage;
  reason: string;
}

export function evaluateRiskGate(data: RiskGateData): RiskGateVerdict {
  if (!(data.kellyFraction > 0)) {
    return {
      blocked: true,
      stoppedAt: "kelly",
      reason: "Kelly fraction is zero or negative — no allocation.",
    };
  }
  if (data.circuitBreakerTripped) {
    return {
      blocked: true,
      stoppedAt: "circuit-breaker",
      reason: "Circuit breaker tripped — all trades paused this session.",
    };
  }
  return {
    blocked: false,
    stoppedAt: "execute",
    reason: "Both controls pass — proceed to execution.",
  };
}

export const riskGateMdx: BlockMdxConfig<RiskGateData> = {
  tag: "RiskGate",
  toAttrs: (data) => ({
    kellyFraction: data.kellyFraction,
    circuitBreakerTripped: data.circuitBreakerTripped ? true : undefined,
    dailyLossLimitPct: data.dailyLossLimitPct,
    hardStopPct: data.hardStopPct,
    trailingActivatePct: data.trailingActivatePct,
    minNotionalUsd: data.minNotionalUsd,
    priceRecheckPct: data.priceRecheckPct,
  }),
  fromAttrs: (attrs) => ({
    kellyFraction: attrs.number("kellyFraction") ?? 0,
    circuitBreakerTripped: attrs.bool("circuitBreakerTripped") ?? undefined,
    dailyLossLimitPct: attrs.number("dailyLossLimitPct"),
    hardStopPct: attrs.number("hardStopPct"),
    trailingActivatePct: attrs.number("trailingActivatePct"),
    minNotionalUsd: attrs.number("minNotionalUsd"),
    priceRecheckPct: attrs.number("priceRecheckPct"),
  }),
};
