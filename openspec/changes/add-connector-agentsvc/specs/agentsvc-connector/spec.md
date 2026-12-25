# agentsvc-connector (delta)

## ADDED Requirements

### Requirement: agentsvc provider definition
The agentsvc provider SHALL declare name `agentsvc`, `request.baseUrl`
`https://agentsvc.io`, auth `presets.auth.bearer()`, timeouts 30 s / 30 s,
one credit pool `default` ("US dollars") and a provider-level PER_CALL
placeholder model. Its `usage.consolidate` SHALL pluck `payment` from the
raw 2xx body and claim `payment.charged_usd` in the `default` pool, omitting
the entry when the receipt is absent. Its
`output.fromResponse` SHALL return the inner `data` of a `{success, data}`
body and pass a body without `data` through.

#### Scenario: A call settles at its published price
- **WHEN** `POST /api/v1/proxy/web-scrape` returns 200
- **THEN** usage is `{credits: {default: 0.0015}, evidence: {CALL: 1}}`
- **AND** the output is the inner `data`, without `success`

#### Scenario: The vendor's receipt differs from the pinned price
- **WHEN** a 200 body reports `payment.charged_usd` 0.002 on web-scrape
- **THEN** usage credits are `{default: 0.002}` and `usage.mismatch.derived`
  is `{default: 0.0015}`

#### Scenario: A 200 without a receipt
- **WHEN** a 200 body has no `payment`
- **THEN** usage credits are the pinned price, without a mismatch

#### Scenario: A 402 is data, zero usage
- **WHEN** an endpoint is called with a malformed credit token
- **THEN** the run completes as HTTP 402, `isProviderError` true, usage
  `{credits: {}, evidence: {}}`, and the vendor body rides through

### Requirement: Seven synchronous POST endpoints
The connector SHALL provide `agentsvc#web-scrape` (0.0015),
`agentsvc#web-search` (0.0055), `agentsvc#news-search` (0.005),
`agentsvc#crypto-news` (0.0025), `agentsvc#email-verify` (0.005),
`agentsvc#domain-check` (0.009) and `agentsvc#sanctions-screen` (0.005),
each `POST /api/v1/proxy/<slug>` with a strict JSON body and a flat
PER_CALL model of the stated US-dollar price.

#### Scenario: Unknown or out-of-range input is rejected
- **WHEN** a body has an unknown key, a missing required field, or a value
  outside the vendor's documented bounds
- **THEN** the run fails with `INVALID_INPUT` before any request is sent
