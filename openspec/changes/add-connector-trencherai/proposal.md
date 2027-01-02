# Proposal: add-connector-trencherai

## Why

TrencherAI (https://aitrencher.xyz) sells deterministic token safety and
on-chain data for trading agents, plus small web and EVM utilities, one
call at a time. The catalog has no pre-buy safety check that combines
bundler and cabal detection, dev holdings, a token score and a thesis
into one verdict, and no Base smart money activity feed. Every answer is
computed by fixed rules from on-chain and market data.

## What Changes

- **connectors/trencherai**: provider and 11 endpoints, all `GET`:
  - `trencherai#api/pre-buy-check` ($0.02): PASS, WARN or FAIL verdict
    with reasons (Base, BSC, Solana).
  - `trencherai#api/anti-bundler` ($0.02): bundler, cabal cluster, wash
    trading and dev holdings (Base, BSC, Solana).
  - `trencherai#api/smart-money/activity` ($0.03): smart money activity
    on Base memecoins.
  - `trencherai#api/score-token` ($0.01): Base token score 0 to 100.
  - `trencherai#api/thesis` ($0.01): token theses, news matches, OG vs
    copycat check.
  - `trencherai#api/hot-tokens` ($0.005): top scoring Base tokens.
  - `trencherai#api/wallet-profile` ($0.005): EVM wallet or contract
    balances, code and nonce.
  - `trencherai#api/url-to-markdown` ($0.002): public page to Markdown.
  - `trencherai#api/domain-intel` ($0.002): DNS, TLS and HTTP for a
    public domain.
  - `trencherai#api/gas-tracker` ($0.001): EVM gas across Base,
    Ethereum, Arbitrum and Optimism.
  - `trencherai#api/ping` ($0.001): paid x402 connectivity test.
- **Auth**: x402-native, no API key. The provider declares an empty
  credential shape and an identity `auth.inject`, the posture proposed
  by the open alienprobe PR #85.
- **Billing**: one credit pool `default` ("US dollars (USDC on Base)").
  Flat `PER_CALL` per endpoint at the price in `x-payment-info` and the
  402 `accepts[0].amount` (read live 2026-12-23). Non-2xx answers settle
  at zero. No `consolidate`: responses carry no usage receipt.
- **Fixtures**: per endpoint, `payment-required.json` (the live 402,
  recorded with `deno task record`) and `synthetic-happy.json` (the
  seller's own bazaar output example from that 402).
- **connectors/ids.lock.json**: the 11 ids above.
- **openspec/changes/add-connector-trencherai**: this proposal. Its
  `design.md` records two connector decisions (D1 live-test gate, D2 chain
  default); no schema, engine or compiler change.

## Capabilities

- `trencherai-connector`.

## Non-goals

- Paying the x402 challenge. The connector describes the endpoints; a
  transport that cannot pay receives the 402 as zero-billed provider
  error data. How the hosted Relay pays an x402 upstream is the open
  question raised in #85 and #88.
- The free routes (`/api/prices`, `/api/free/gas-tracker`) and the
  remote MCP server.

## Impact

- New provider `trencherai`; no change to existing connectors.
