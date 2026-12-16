# hirepulse-connector (delta)

## ADDED Requirements

### Requirement: HirePulse provider definition
The hirepulse provider SHALL declare:
- name `hirepulse`
- `request.baseUrl` `https://api.gethirepulse.xyz/v1`
- auth `presets.auth.bearer()`, carrying a prepaid HirePulse credit key
- a single `default` credit pool labelled "US dollars"
- timeouts of 60 s per request and 65 s per run
- a provider-level `output.fromError` that reads `detail` (falling back
  to "HirePulse API error") and passes `code` through when present.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** `hirepulse#company-intent` exists

### Requirement: Billing per result with data
`company-intent` SHALL be `PER_UNIT` on `Unit.RESULT`, consuming 0.01 of
the `default` (US dollar) pool per result. The rate card is the
`x-payment-info` price on `POST /v1/company-intent` in
https://api.gethirepulse.xyz/openapi.json (fixed, USD 0.010000, verified
2026-12-11). The estimate SHALL be 1 RESULT. The evidence SHALL count
1 RESULT only when the response's top-level `status` is `ok`, and SHALL
omit the key for the other documented statuses (`no_open_jobs`,
`unreachable`, `not_found`). There is no `consolidate`, because the derived
fold is the bill.

#### Scenario: Result with data
- **WHEN** a `hirepulse#company-intent` run returns 200 with
  `status: "ok"`
- **THEN** usage is `{credits: {default: 0.01}, evidence: {RESULT: 1}}`

#### Scenario: No data is free
- **WHEN** a `hirepulse#company-intent` run returns 200 with
  `status: "not_found"`
- **THEN** usage is `{credits: {}, evidence: {}}`

#### Scenario: Errors are free
- **WHEN** the vendor answers 401
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}`

### Requirement: Bare-hostname input
The body SHALL be `{domain}`. `domain` SHALL be a bare hostname of 3 to
253 characters: labels of letters, digits and hyphens, joined by dots,
with at least one dot.

#### Scenario: Path separator rejected
- **WHEN** a caller passes `domain: "ramp/com"`
- **THEN** the run fails with INVALID_INPUT before any network call

#### Scenario: Full URL rejected
- **WHEN** a caller passes `domain: "https://ramp.com"`
- **THEN** the run fails with INVALID_INPUT before any network call
