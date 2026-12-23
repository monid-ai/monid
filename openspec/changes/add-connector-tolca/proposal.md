# Proposal: add-connector-tolca

## Why

The catalog has no leaf for checks an agent runs before it pays, onboards
or contracts a counterparty: sanctions screening, KYB verification, or a
check of an x402 payment request before signing it. Agents that pay
third parties at runtime need exactly these, and Monid already routes the
payments-adjacent and enrichment calls around them.

Tolca (https://tolca.tonbot.ca) sells these checks per call to agents
over x402 (USDC on Base and Solana). It also exposes a partner twin of
every route for resellers, authenticated by a header key instead of an
on-chain payment. Mechanically it is an easy fit: one host, one header,
four synchronous JSON POSTs, flat dollar prices, no usage meter in any
response. Nothing here needs a new engine capability, so the change
carries no `design.md` (the AGENT.md rule for a port that moves no
contract).

## What Changes

- **connectors/tolca** — 4 synchronous POST endpoints against
  `https://tolca.tonbot.ca/partner/v1/<service>`,
  `presets.auth.header("x-tolca-partner-key")`, 60 s request / 60 s run
  (company-enrich reads the company's website live; payment-check may
  fetch the seller's 402), one pool of US dollars.
  - `v1/sanctions-check` — one company name against the US Consolidated
    Screening List (incl. OFAC SDN), UK, EU and Canadian lists, refreshed
    daily: allow / review / block, risk score, matches with official
    references, Ed25519-signed receipt. $0.005 per call.
  - `v1/verify-business` — KYB: sanctions, UK Companies House, Canada
    federal corporations, GLEIF, contractor licences (QC, WA, OR). $0.05
    per call.
  - `v1/company-enrich` — company profile read live from the company's
    own website, with the page each phone and email came from, plus the
    same official screening. $0.02 per call; no website found is a 404,
    which Tolca never charges and the engine zero-bills.
  - `v1/payment-check` — one x402 payment request (a seller URL, the full
    402 body, or one `accepts` entry): payTo wallet vs OFAC SDN crypto
    addresses, Circle's USDC freeze and a scam list, official USDC on 13
    networks, price and wallet vs the seller's public listing; returns an
    invoice hash with a deadline and a signed receipt. $0.01 per call.
- **Identities keep the public path.** The wire path is
  `/partner/v1/<service>`, the reseller twin of the public x402 route
  `/v1/<service>` (same input, same output). `/partner` is transport
  plumbing, so every def pins `endpoint: "/v1/<service>"` (design D22)
  and the ids read `tolca#v1/sanctions-check` and so on.
- **Billing is the published list price, flat.** Each endpoint is
  `PER_CALL` in the `default` pool ("US dollars"), pinned to the price in
  the `x-payment-info` block of https://tolca.tonbot.ca/openapi.json
  (read 2026-12-01). No response carries a meter, so there is no
  `consolidate`; the derived fold settles.
- **Input mirrors** follow the published OpenAPI and, for payment-check,
  Tolca's own validator (the `accepts` entry shape, v1 and v2 amount
  fields, the three opt-in checks `first_payment_check`,
  `live_seller_check`, `exposure`). Length bounds appear only where the
  vendor states one (`name` on sanctions-check: `maxLength: 160` in
  Tolca's MCP tool schema).
- **Cross-field rules are bound, not left to the vendor's 400.**
  company-enrich binds a union of `.required` arms (`domain` or `name`,
  both allowed); payment-check binds three strict arms, one per selector,
  each `.omit()`-ing the other two (exactly one of `requirements`,
  `payment_required`, `url`), the litescrape D7 form.
- **New leaf `compliance-screening`** in `connectors/categories.ts`:
  "Sanctions screening, KYB and counterparty checks before paying,
  onboarding or contracting." No existing leaf describes these checks.
- **Fixtures are recorded** against the live partner route on
  2026-12-02 with a temporary key (revoked after recording): a block and
  a clear for sanctions-check, one happy chain each for the other three,
  and the 401 an invalid key returns. Bodies trimmed and scrubbed with
  the recorder's own `trimJson` / `scrubJson`; the one published phone
  number left by the scrub was replaced by hand. The 401 of the other
  three endpoints is a `synthetic-` chain: the partner key middleware is
  one function shared by every route, so its body is the recorded one.
- **Tests:** one `endpoint.test.ts` per endpoint (happy with a whole-usage
  and whole-body assertion, provider error, schema gate with a passing
  near-twin, live gated on `TOLCA_API_KEY`); `connector.test.ts` pins the
  provider (four PER_CALL docs on the partner route, one auth fn).

## Capabilities

- `tolca-connector`.

## Precedents

- exa, akta: `presets.auth.header(...)`, synchronous JSON calls.
- fundable, keenable: flat `PER_CALL` docs with compiler-synthesized
  empty quantities.
- alibaba, apify: `endpoint:` pinned when the wire path is plumbing.
- channel3, vaquill: a port with no contract change carries no
  `design.md`.

## Non-goals

- **web-search** and Tolca's other routes are not ported in this change.
- **No `.strict()` mirrors.** Tolca ignores unknown fields; the
  `payment-check` entry shapes are deliberately passthrough because
  x402 sellers add fields of their own.
- **No dollar conversion, rate limit or visibility in the doc** beyond
  the pinned list price; reseller terms are hosted.

## Impact

- New: `connectors/tolca/**` (provider, 4 endpoints with their mirrors,
  6 recorded and 3 synthetic fixtures, a provider suite and one test file
  per endpoint), this change.
- `connectors/categories.ts`: one new leaf.
- No schema, compiler, or engine change; `ENGINE_VERSION` untouched.
