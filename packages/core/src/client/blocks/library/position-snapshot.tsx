import { defineBlock } from "../types.js";
import type { BlockReadProps } from "../types.js";
import {
  isSnapshotStale,
  positionSnapshotMdx,
  positionSnapshotSchema,
  type PositionSnapshotData,
} from "./position-snapshot.config.js";

/**
 * `position-snapshot` block — a live exchange equity + position card. Renders a
 * prominent "live-fetch required" warning whenever the equity figure is null or
 * has no fetch timestamp, encoding the quant_v4 rule that capital numbers must be
 * live-verified, never stated from memory. App-neutral `an-block` classes +
 * `--wf-*` tokens theme it in any host.
 */
export function PositionSnapshotBlock({
  data,
  blockId,
  title,
}: BlockReadProps<PositionSnapshotData>) {
  const stale = isSnapshotStale(data);
  return (
    <section
      className="an-block an-position-snapshot plan-block plan-position-snapshot"
      data-block-id={blockId}
      data-stale={stale}
    >
      {title && <div className="an-block-label plan-block-label">{title}</div>}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "0.6rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: "0.75em", color: "var(--wf-muted)" }}>
            {data.wallet}
          </div>
          <div style={{ fontWeight: 600, fontSize: "1.25em" }}>
            {data.equityUsd == null ? "— live-fetch required" : data.equityUsd}
          </div>
        </div>
        <div style={{ fontSize: "0.75em", color: "var(--wf-muted)" }}>
          {data.asOf ? `as of ${data.asOf}` : "no fetch time"}
        </div>
      </div>
      {stale && (
        <div
          role="alert"
          className="an-position-stale"
          style={{
            marginTop: "0.5rem",
            padding: "0.4rem 0.6rem",
            borderRadius: "6px",
            border: "1px solid var(--wf-border)",
            fontSize: "0.8em",
          }}
        >
          ⚠ Equity is not live-verified. Re-fetch from the exchange before
          trusting this figure — never quote capital from memory.
        </div>
      )}
      {data.positions && data.positions.length > 0 && (
        <table
          style={{
            width: "100%",
            marginTop: "0.6rem",
            borderCollapse: "collapse",
            fontSize: "0.85em",
          }}
        >
          <thead>
            <tr style={{ textAlign: "left", color: "var(--wf-muted)" }}>
              <th style={{ padding: "0.2rem 0.4rem" }}>Symbol</th>
              <th style={{ padding: "0.2rem 0.4rem" }}>Side</th>
              <th style={{ padding: "0.2rem 0.4rem" }}>Size</th>
              <th style={{ padding: "0.2rem 0.4rem" }}>uPnL</th>
            </tr>
          </thead>
          <tbody>
            {data.positions.map((p, i) => (
              <tr key={`${p.symbol}-${i}`}>
                <td style={{ padding: "0.2rem 0.4rem" }}>{p.symbol}</td>
                <td style={{ padding: "0.2rem 0.4rem" }}>{p.side}</td>
                <td style={{ padding: "0.2rem 0.4rem" }}>{p.size ?? "—"}</td>
                <td style={{ padding: "0.2rem 0.4rem" }}>
                  {p.unrealizedPnlUsd ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** Full client spec for the `position-snapshot` block (schema + MDX + Read). */
export const positionSnapshotBlock = defineBlock<PositionSnapshotData>({
  type: "position-snapshot",
  schema: positionSnapshotSchema,
  mdx: positionSnapshotMdx,
  Read: PositionSnapshotBlock,
  placement: ["block"],
  editSurface: "panel",
  label: "Position snapshot",
  description:
    "A live exchange equity + open-position card that shows a 'live-fetch required' warning when the equity figure is null or has no fetch timestamp, enforcing that capital numbers are live-verified rather than stated from memory.",
  empty: () => ({
    wallet: "0x4F62…1597",
    equityUsd: null,
    positions: [{ symbol: "ETH", side: "short (CLMM hedge)" }],
  }),
});
