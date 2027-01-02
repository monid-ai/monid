# trencherai-connector

## ADDED Requirements

### Requirement: Eleven paid GET endpoints
The connector SHALL expose the 11 paid `/api/*` endpoints of
`https://api.aitrencher.xyz` as `GET` endpoints with strict query
schemas mirroring the live OpenAPI, and flat per-call prices of $0.001
(`ping`, `gas-tracker`), $0.002 (`url-to-markdown`, `domain-intel`),
$0.005 (`hot-tokens`, `wallet-profile`), $0.01 (`score-token`,
`thesis`), $0.02 (`anti-bundler`, `pre-buy-check`) and $0.03
(`smart-money/activity`).

#### Scenario: Estimate
- **WHEN** a caller estimates `trencherai#api/pre-buy-check` with a
  valid address
- **THEN** the estimate is `{credits: {default: 0.02}, evidence: {CALL: 1}}`

### Requirement: No credential
The provider SHALL declare an empty credential shape and an identity
`auth.inject`.

#### Scenario: Compiled credential shape
- **WHEN** `trencherai#api/ping` is compiled
- **THEN** `auth.credentials.properties` is `{}`

### Requirement: Unpaid 402 is data
- **WHEN** a transport that cannot pay x402 receives the 402 challenge
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}` and a message starting with
  `payment_required`

### Requirement: Input gate
- **WHEN** a caller passes an undeclared key or a value outside the
  declared type, enum, range or pattern
- **THEN** the run fails with INVALID_INPUT before any network call
