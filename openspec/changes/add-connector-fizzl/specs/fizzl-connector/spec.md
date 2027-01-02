# fizzl-connector (delta)

## ADDED Requirements

### Requirement: Fizzl provider definition
The fizzl provider SHALL declare name `fizzl`, no provider `baseUrl`, auth
`presets.auth.header("X-API-Key")`, timeouts of 30 s per request and per run,
and a single `default` credit pool labelled "US dollars". Every endpoint SHALL
set its own `request.baseUrl`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `fizzl#doctor/preflight`, `fizzl#presign/check`,
  `fizzl#presign/token` and `fizzl#ichimoku/signal` exist, each with the
  `X-API-Key` header injection

### Requirement: Flat per-call billing at the published price
Every endpoint SHALL be leaf `PER_CALL` on the `default` pool:
`doctor/preflight` 0.001, the other three 0.01 — the x402 price each
service publishes in its openapi.json (checked 2026-12-16). No
`consolidate`: the services return no per-response meter.

#### Scenario: Flat settle
- **WHEN** a `fizzl#presign/token` run returns 200
- **THEN** usage is `{credits: {default: 0.01}, evidence: {CALL: 1}}`

#### Scenario: Errors are free
- **WHEN** a service answers 401 (unknown partner key)
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}`

### Requirement: Faithful input mirrors
Each endpoint's input SHALL mirror the service's published parameters and
request body: Doctor's query (`url` required as a URI, `method` GET|POST,
`body`, `max_usd`, `network`, `client` gateway, `pay_to`); presign-guard's
check body (`type` required and enumerated, `chainId` limited to the ten
published chain ids, `network` and `method` and `lang` enumerated, `message`
at most 16,384 characters, `transaction` at most 12,000, `transactions` at
most 16, `intent` at most 500, plus `tx`, `nep413`, `x402` and `mandate`
objects); the token check's `chain` (13 published values) and `address`;
Ichimoku's `pair` pattern and `interval` enum.

#### Scenario: Near-valid input rejected
- **WHEN** a caller sends a valid approval check with `type: "transfer"`
  or `chainId: 5`
- **THEN** the run fails with INVALID_INPUT before any network call

#### Scenario: Pair pattern enforced
- **WHEN** a caller asks `fizzl#ichimoku/signal` for `BTC/USDT`
- **THEN** the run fails with INVALID_INPUT before any network call
