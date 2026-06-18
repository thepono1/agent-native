# Native quant_v4 plan blocks — build spec

Branch: `feat/quant-blocks`. Goal: promote the four MDX-template trading blocks
(shipped in the skill's `references/quant-blocks.md`) into first-class native
React blocks that render and round-trip like `callout`/`diagram`.

## Where blocks are defined (verified paths)

A block type is NOT added in `templates/plan` — that template registers no
app-only blocks. The library is shared in `@agent-native/core`:

1. **Schema + MDX config (React-free):** `packages/core/blocks` — add the zod
   schema and MDX serialize/parse config, then surface it through
   `registerLibraryBlockConfigs` (consumed by
   `templates/plan/shared/plan-block-registry.ts`).
2. **React Read/Edit components:** `templates/plan/app/components/plan/planBlocks.tsx`
   — register the same block WITH its `Read`/`Edit` components.
3. **Agent vocabulary:** automatic via `describePlanBlocksForAgent()` /
   `get-plan-blocks` once the schema is registered — no manual edit.
4. **Tests:** mirror `templates/plan/server/plan-block-registry.spec.ts`
   (serialize → MDX → parse round-trip) for each new block.

## Block 1 — `risk-gate` (build first)

- **type:** `risk-gate`  **mdxTag:** `<RiskGate>`
- **schema fields:**
  - `kellyFraction: number` (0–1; render red if ≤ 0 → "ZERO ALLOCATION")
  - `circuitBreakerTripped: boolean`
  - `dailyLossPct: number` (stop at 5)
  - `hardStopPct: number` (max 2)  `trailingActivatePct: number` (0.5)
  - `minNotional: number` (10)  `priceRecheckPct: number` (0.5)
- **render:** horizontal 3-stage gate (Kelly → CircuitBreaker → Execute) with a
  pass/block pill between stages computed from the data (block if `kellyFraction
  <= 0` or `circuitBreakerTripped`). Use `--wf-*` tokens, no hex, no fonts.
- **invariant the component must encode:** Kelly first, breaker second; a Kelly
  pass never overrides a tripped breaker.

## Blocks 2–4 (same pattern)

- `backtest-metrics`: fields `sharpe, dsr, psr, maxDrawdownPct, trades, inSample:boolean`;
  render metric cards with a pass/fail badge vs configurable gates.
- `position-snapshot`: fields `wallet, equityUsd:string|null, asOf, positions[]`;
  must render `equityUsd: null` as "live-fetch required" (never a memory number).
- `strategy-state-machine`: thin wrapper over the existing `mermaid` block with a
  `states`/`transitions` typed shape compiled to `stateDiagram-v2`.

## Until merged

Use the MDX templates in `references/quant-blocks.md` — verified via
`plan local check` (validation passed, noDb). They give the same visuals on the
stock renderer with zero build.
