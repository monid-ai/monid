# Proposal: add-connector-fizzl

## Why

[Fizzl](https://fizzl.eu) runs three small pay-per-call services for agents
that hold money: x402 Doctor (is this paid x402 API safe to pay?),
presign-guard (is this transaction, approval, signature or token safe to sign
or buy?) and Ichimoku Signal (an Ichimoku Cloud reading for a crypto pair).
Each is sold per call over x402 at a fixed USD price, and each accepts one
partner key in `X-API-Key` instead of a payment, so they fit the connector
standard without a wallet. Submitted by the vendor (Fizzl13). It adds a
category the catalog does not have yet: checks an agent runs before it pays
or signs.

## What Changes

- **connectors/fizzl** — provider (`presets.auth.header("X-API-Key")`, no
  provider `baseUrl`: three hosts, so every endpoint sets its own
  `request.baseUrl`, the tinyfish posture) + 4 endpoints, all leaf
  `PER_CALL` in a USD `default` pool at the vendor's published x402 price:
  - `doctor/preflight` — `GET https://x402-doctor.fizzl.eu/api/v1/preflight`,
    $0.001 (endpoint-level model override).
  - `presign/check` — `POST https://presign-guard.fizzl.eu/v1/check`, $0.01.
  - `presign/token` — `GET https://presign-guard.fizzl.eu/v1/token`, $0.01.
  - `ichimoku/signal` — `GET https://ichimoku-signal.fizzl.eu/signal/{pair}`,
    $0.01; identity pinned with `endpoint` because the native path carries a
    placeholder.
- **Faithful input mirrors** of each service's published OpenAPI (checked
  2026-12-16), enums and length caps included. presign-guard's per-`type`
  field requirements (an `allOf` of if/then rules) stay with the vendor,
  which answers 400 naming the missing field; they are listed in the
  endpoint's `meta.notes`.
- **Category leaf `agent-payment-safety`** in `connectors/categories.ts`.
  The other endpoints also use the existing `onchain-data`, `token-prices`
  and `crypto-signals`.
- **Provider-level synthetic fixtures** — one happy chain and one 401 chain
  per endpoint, shaped from the published response schemas; no vendor key
  existed for Monid yet. Real recordings follow once one is issued.
- **openspec/changes/add-connector-fizzl** — this proposal; no `design.md`
  (no schema/engine contract change, no new Units).

## Capabilities

- `fizzl-connector`.

## Non-goals

- x402 Doctor's other paid routes (`/api/v1/preflight/batch`,
  `/api/v1/preflight/deep`, `/api/v1/diagnose`, `/api/v1/fix`) and
  presign-guard's `/v1/explain`: a follow-up once the first four are in.
- Ichimoku's `format=html` (a human paywall page; agents use JSON).
- Ichimoku's `/scan` and `/setups` (multi-pair products with their own
  pricing).

## Impact

New connector tree and one category leaf; no schema/engine/compiler
changes — version stays.
