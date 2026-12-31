# Proposal: add-connector-widulex

## Why

Widulex publishes three niche on-chain datasets that the existing catalog does
not cover: Aerodrome sAERO voter performance on Base (realised APR, fees,
incentive earnings, position allocations), Metric OMM LP performance on Base
(earned, PnL, APR, in-range time), and PerpCity perps taker volume on Arbitrum
One (daily volume, markets, open interest, fees). Each is computed from
indexed protocol events, not raw RPC or token prices, and is exposed by a
public, stateless MCP server at `https://mcp.widulex.xyz/mcp` with no key.

The connector gives Monid agents the same 11 read-only tools the MCP server
exposes, with the MCP result's JSON text unwrapped into a normal output
payload. Nothing in the engine changes: the endpoints are declarative POSTs
against one URL, the provider declares a flat per-call price, and no
lifecycle or credential is needed because the MCP server is stateless and
anonymous.

## What Changes

- **connectors/widulex** — one provider, 11 endpoints against
  `https://mcp.widulex.xyz/mcp`:
  - sAERO (Base): `saero_statistics`, `saero_top_positions`,
    `saero_position`, `saero_top_owners`.
  - Metric OMM (Base): `metric_summary`, `metric_top_lps`,
    `metric_address`, `metric_pool`.
  - PerpCity (Arbitrum One): `perpcity_summary`, `perpcity_daily`,
    `perpcity_markets`.
- **Flat pricing.** Provider-level `PER_CALL` at $0.02 per call in the USD
  credit pool; no composite lines because every tool returns one answer for
  one flat price.
- **MCP envelope.** Each endpoint's `input.toRequest` wraps the validated body
  in a JSON-RPC `tools/call` envelope; a provider-level
  `output.fromResponse` parses `result.content[0].text` as JSON and surfaces a
  JSON-RPC `error` if present.
- **Faithful mirrors.** Every `schema/inputs.ts` mirrors the MCP tool's
  `inputSchema` with optionality only; defaults (`window`, `tier`, `basis`,
  `sort`, `limit`, `min_value_usd`) are applied at the binding, and the three
  required identifiers (`saero_position.id`, `metric_address.address`,
  `metric_pool.pool`) are required at the binding.
- **No auth, no lifecycle.** The `auth` credential shape is empty and the
  injector is the identity function; the MCP server is stateless, so no
  initialize/session handshake is needed.
