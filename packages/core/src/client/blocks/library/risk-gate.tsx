import { defineBlock } from "../types.js";
import type { BlockReadProps } from "../types.js";
import {
  evaluateRiskGate,
  riskGateMdx,
  riskGateSchema,
  type RiskGateData,
  type RiskGateStage,
} from "./risk-gate.config.js";

/**
 * `risk-gate` block — renders the quant_v4 order-sizing control sequence as a
 * three-stage gate (Kelly → circuit breaker → execute). The verdict is computed
 * from the block data via {@link evaluateRiskGate}, so the visual can never
 * disagree with the numbers. Uses the app-neutral `an-block` classes plus the
 * plan `--wf-*` / `.diagram-*` tokens so it themes correctly in any host and in
 * the sketch surface.
 *
 * Edit is the auto-generated schema editor (scalar fields), so this block ships
 * a `Read` only; the registry supplies the introspect-driven `Edit`.
 */
const STAGES: { key: RiskGateStage; title: string; sub: string }[] = [
  { key: "kelly", title: "1 · Kelly", sub: "per-trade · ≤ 0 ⇒ zero" },
  {
    key: "circuit-breaker",
    title: "2 · Circuit breaker",
    sub: "per-session · global stop",
  },
  { key: "execute", title: "3 · Execute", sub: "size + place order" },
];

export function RiskGateBlock({
  data,
  blockId,
  title,
}: BlockReadProps<RiskGateData>) {
  const verdict = evaluateRiskGate(data);
  const limits: string[] = [];
  if (data.dailyLossLimitPct != null)
    limits.push(`${data.dailyLossLimitPct}% daily stop`);
  if (data.hardStopPct != null) limits.push(`${data.hardStopPct}% hard stop`);
  if (data.trailingActivatePct != null)
    limits.push(`trail @ +${data.trailingActivatePct}%`);
  if (data.priceRecheckPct != null)
    limits.push(`re-check ±${data.priceRecheckPct}%`);
  if (data.minNotionalUsd != null)
    limits.push(`$${data.minNotionalUsd} min`);

  return (
    <section
      className="an-block an-risk-gate plan-block plan-risk-gate"
      data-block-id={blockId}
      data-blocked={verdict.blocked}
      data-stopped-at={verdict.stoppedAt}
    >
      {title && <div className="an-block-label plan-block-label">{title}</div>}
      <div
        className="diagram-panel"
        style={{
          display: "flex",
          gap: "0.6rem",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        {STAGES.map((stage, i) => {
          // A stage is reached unless an earlier stage stopped the gate.
          const reachedIndex = STAGES.findIndex(
            (s) => s.key === verdict.stoppedAt,
          );
          const isStop = verdict.blocked && stage.key === verdict.stoppedAt;
          const reached = i <= reachedIndex;
          return (
            <div
              key={stage.key}
              style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}
            >
              <div
                className="diagram-card"
                data-state={isStop ? "blocked" : reached ? "pass" : "skipped"}
                style={{
                  padding: "0.6rem 0.8rem",
                  border: "1px solid var(--wf-border)",
                  borderRadius: "8px",
                  background: "var(--wf-surface)",
                  opacity: reached ? 1 : 0.45,
                }}
              >
                <div style={{ fontWeight: 600 }}>{stage.title}</div>
                <div
                  className="diagram-muted"
                  style={{
                    color: "var(--wf-muted)",
                    fontSize: "0.8em",
                    marginTop: "0.2rem",
                  }}
                >
                  {stage.sub}
                </div>
              </div>
              {i < STAGES.length - 1 && (
                <span
                  className="diagram-pill"
                  style={{ color: "var(--wf-muted)" }}
                >
                  {isStop ? "✕" : "▶"}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div
        className="an-risk-gate-verdict"
        data-blocked={verdict.blocked}
        style={{ marginTop: "0.7rem", fontSize: "0.9em" }}
      >
        <strong>
          Kelly {data.kellyFraction <= 0 ? "≤ 0" : `${data.kellyFraction}`}
          {" · "}
          {verdict.blocked ? "BLOCKED" : "PASS"}
        </strong>{" "}
        <span style={{ color: "var(--wf-muted)" }}>— {verdict.reason}</span>
      </div>
      {limits.length > 0 && (
        <div
          className="diagram-muted"
          style={{
            marginTop: "0.35rem",
            color: "var(--wf-muted)",
            fontSize: "0.8em",
          }}
        >
          {limits.join(" · ")}
        </div>
      )}
    </section>
  );
}

/** Full client spec for the `risk-gate` block (schema + MDX + Read). */
export const riskGateBlock = defineBlock<RiskGateData>({
  type: "risk-gate",
  schema: riskGateSchema,
  mdx: riskGateMdx,
  Read: RiskGateBlock,
  placement: ["block"],
  editSurface: "panel",
  label: "Risk gate",
  description:
    "A quant trading order-sizing gate that renders the fixed Kelly → circuit-breaker → execute control sequence and computes the pass/blocked verdict from the data (non-positive Kelly or a tripped breaker blocks; Kelly never overrides the breaker).",
  empty: () => ({
    kellyFraction: 0.02,
    circuitBreakerTripped: false,
    dailyLossLimitPct: 5,
    hardStopPct: 2,
    trailingActivatePct: 0.5,
    minNotionalUsd: 10,
    priceRecheckPct: 0.5,
  }),
});
