# adpulselabs-connector (delta)

## ADDED Requirements

### Requirement: AdPulse Labs provider definition
The `adpulselabs` provider SHALL declare name `adpulselabs`,
`request.baseUrl` `https://api.openagentgateway.shop`, auth
`presets.auth.header("X-Monid-Secret")`, timeouts `{requestMs: 45000,
runMs: 45000}`, and a single `default` credit pool labelled `"US dollars"`.
It SHALL NOT declare `usage.consolidate`, `input.toRequest`,
`output.fromError`, or a `lifecycle`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly nine endpoints exist under `adpulselabs#`:
  `workday/jobs`, `greenhouse/jobs`, `ashby/jobs`, `lever/jobs`,
  `rolesignal/jobs`, `adpulse/search`, `stackscope/scan`,
  `sitebrief/enrich`, and `sec/ticker/{symbol}`, each targeting
  `https://api.openagentgateway.shop/<path>`

### Requirement: Flat per-call US dollar billing
Every endpoint SHALL use `UsageModelKind.PER_CALL` in the `default`
US dollars credit pool (`0.001` for `workday/jobs`, `rolesignal/jobs`,
`adpulse/search`, and `sitebrief/enrich`; `0.0005` for
`greenhouse/jobs`, `ashby/jobs`, `lever/jobs`, `stackscope/scan`, and
`sec/ticker/{symbol}`). Vendor non-2xx responses SHALL be zero-billed.

#### Scenario: Successful settle
- **WHEN** an `adpulselabs` endpoint returns HTTP 200
- **THEN** `isProviderError` is false and `usage` is
  `{credits: {default: <rate>}, evidence: {CALL: 1}}`

#### Scenario: Provider error
- **WHEN** any `adpulselabs` endpoint receives HTTP 401 from the gateway
- **THEN** `isProviderError` is true, `usage` is
  `{credits: {}, evidence: {}}`, and `output` is the raw gateway body
  (`{"error": "unauthorized"}`)

### Requirement: Strict input mirrors
All nine endpoints SHALL declare `.strict()` input schemas with zero
`.default()` keywords and documented vendor bounds (`maxItems` 1-500,
`maxResults` 1-50, `maxPagesPerDomain` 1-6, safe ticker/CIK regex on
`pathParams.symbol`, and empty strict `queryParams` on
`sec/ticker/{symbol}`).

#### Scenario: Schema gate
- **WHEN** a run supplies an unknown query key, an out-of-range limit,
  a missing required parameter, or a malformed `symbol`
- **THEN** the engine fails with `INVALID_INPUT` before any request
  leaves
