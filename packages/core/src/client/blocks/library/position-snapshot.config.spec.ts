import { describe, expect, it } from "vitest";
import type { BlockAttrReader } from "@agent-native/core/blocks/server";
import {
  isSnapshotStale,
  positionSnapshotMdx,
  positionSnapshotSchema,
  type PositionSnapshotData,
} from "./position-snapshot.config.js";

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

function roundTrip(data: PositionSnapshotData): PositionSnapshotData {
  const attrs = positionSnapshotMdx.toAttrs(data) as Record<string, unknown>;
  return positionSnapshotMdx.fromAttrs(reader(attrs), "");
}

describe("position-snapshot block config", () => {
  it("parses a null equity figure (live-fetch required)", () => {
    const data = { wallet: "0x4F62…1597", equityUsd: null };
    expect(positionSnapshotSchema.parse(data)).toMatchObject({
      equityUsd: null,
    });
  });

  it("parses a live equity figure with positions", () => {
    const data = {
      wallet: "0x4F62…1597",
      equityUsd: "$25,431.10",
      asOf: "2026-06-18T11:00:00Z",
      positions: [{ symbol: "ETH", side: "short" }],
    };
    expect(positionSnapshotSchema.parse(data)).toMatchObject({
      equityUsd: "$25,431.10",
    });
  });

  it("rejects an empty wallet", () => {
    expect(() =>
      positionSnapshotSchema.parse({ wallet: "", equityUsd: null }),
    ).toThrow();
  });

  it("round-trips a null equity through MDX attrs as null, not undefined", () => {
    const data: PositionSnapshotData = {
      wallet: "0x4F62…1597",
      equityUsd: null,
    };
    expect(roundTrip(data).equityUsd).toBeNull();
  });

  it("round-trips a live snapshot", () => {
    const data: PositionSnapshotData = {
      wallet: "0x4F62…1597",
      equityUsd: "$25,431.10",
      asOf: "2026-06-18T11:00:00Z",
      positions: [{ symbol: "ETH", side: "short (CLMM hedge)" }],
    };
    expect(roundTrip(data)).toEqual(data);
  });
});

describe("position-snapshot staleness — capital must be live-verified", () => {
  it("is stale when equity is null", () => {
    expect(isSnapshotStale({ wallet: "w", equityUsd: null })).toBe(true);
  });

  it("is stale when there is no fetch time", () => {
    expect(isSnapshotStale({ wallet: "w", equityUsd: "$10" })).toBe(true);
  });

  it("is fresh only with a value AND a fetch time", () => {
    expect(
      isSnapshotStale({ wallet: "w", equityUsd: "$10", asOf: "2026-06-18" }),
    ).toBe(false);
  });
});
