import { z } from "zod";
import type { BlockMdxConfig } from "../types.js";

/**
 * Pure (React-free) part of the `position-snapshot` block: a live exchange
 * position + equity card. It encodes the quant_v4 invariant that a capital figure
 * must be live-fetched, never stated from memory — `equityUsd` is nullable and
 * the renderer shows an explicit "live-fetch required" warning when it is null or
 * missing `asOf`. Positions are a JSON attribute (array of objects).
 */

export interface SnapshotPosition {
  /** Asset symbol, e.g. "ETH". */
  symbol: string;
  /** "long" | "short" | freeform label such as "CLMM hedge". */
  side: string;
  /** Size as authored (string to preserve precision). */
  size?: string;
  /** Unrealized PnL in USD as authored. */
  unrealizedPnlUsd?: string;
}

export interface PositionSnapshotData {
  /** Wallet / account label (may be truncated, e.g. "0x4F62…1597"). */
  wallet: string;
  /** Account equity in USD. `null` ⇒ must be live-fetched before trusting. */
  equityUsd: string | null;
  /** ISO-ish timestamp of the fetch. Absent ⇒ treat the figure as stale. */
  asOf?: string;
  positions?: SnapshotPosition[];
}

const positionSchema = z.object({
  symbol: z.string().min(1),
  side: z.string().min(1),
  size: z.string().optional(),
  unrealizedPnlUsd: z.string().optional(),
});

export const positionSnapshotSchema = z.object({
  wallet: z.string().min(1),
  // `null` is a first-class value: it forces the "live-fetch required" state.
  equityUsd: z.union([z.string(), z.null()]),
  asOf: z.string().optional(),
  positions: z.array(positionSchema).optional(),
}) as unknown as z.ZodType<PositionSnapshotData>;

/** True when the equity figure cannot be trusted (null, or no fetch time). */
export function isSnapshotStale(data: PositionSnapshotData): boolean {
  return data.equityUsd == null || !data.asOf;
}

export const positionSnapshotMdx: BlockMdxConfig<PositionSnapshotData> = {
  tag: "PositionSnapshot",
  toAttrs: (data) => ({
    wallet: data.wallet,
    // Encode null explicitly so it round-trips to the stale state rather than
    // silently dropping to undefined.
    equityUsd: data.equityUsd === null ? "null" : data.equityUsd,
    asOf: data.asOf,
    positions: data.positions,
  }),
  fromAttrs: (attrs) => {
    const raw = attrs.string("equityUsd");
    return {
      wallet: attrs.string("wallet") ?? "",
      equityUsd: raw === undefined || raw === "null" ? null : raw,
      asOf: attrs.string("asOf"),
      positions: attrs.array<SnapshotPosition>("positions"),
    };
  },
};
