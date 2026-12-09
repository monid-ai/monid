# jobpostingsapi-connector (delta)

## ADDED Requirements

### Requirement: JobPostings API provider definition
The `jobpostingsapi` provider SHALL declare name `jobpostingsapi`,
`request.baseUrl` `https://api.jobpostingsapi.com`, auth
`presets.auth.header("x-api-key")`, a single `default` credit pool labelled
`"US dollars"`, a provider-level `usage.estimate` promising `RESULT: 1`, and
a provider-level `output.fromError` reading `msg`, then `message`, then
`error` from error envelopes.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** `jobpostingsapi#v1/jobs/search`, `jobpostingsapi#v1/jobs/detail`,
  `jobpostingsapi#v1/companies/jobs`, and
  `jobpostingsapi#v1/tools/ats-detector` exist

### Requirement: Zero-on-empty hit-based USD billing
Each endpoint SHALL declare a `PER_UNIT` (`Unit.RESULT`) model against the
`default` US-dollar credit pool (`$0.0015` on `v1/jobs/search` and
`v1/companies/jobs`; `$0.0010` on `v1/jobs/detail` and
`v1/tools/ats-detector`) and settle `1` only when the HTTP 200 payload carries
a non-empty result (`$.data.length > 0`, non-empty `$.data.id`, or
`$.data.detected === true`), settling `0` (`$0`) on empty HTTP 200 responses
and zero usage on non-2xx responses.

#### Scenario: Non-empty search hit settles $0.0015
- **WHEN** `jobpostingsapi#v1/jobs/search` returns HTTP 200 with a non-empty
  `data` array
- **THEN** usage is `{credits: {default: 0.0015}, evidence: {RESULT: 1}}`

#### Scenario: Empty search or undetected ATS settles $0
- **WHEN** `jobpostingsapi#v1/jobs/search` returns HTTP 200 with `data: []`
  or `jobpostingsapi#v1/tools/ats-detector` returns HTTP 200 with
  `data.detected: false`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Provider errors settle $0
- **WHEN** the vendor returns HTTP 404 or HTTP 422
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}`

### Requirement: Strict input validation
Every endpoint's `pathParams` and `queryParams` schemas SHALL be `.strict()`,
enforcing `limit` within `1..100`, `page >= 1`, required `id` on
`v1/jobs/detail`, required `slug` on `v1/companies/jobs`, and required
`company` on `v1/tools/ats-detector`.

#### Scenario: Invalid parameter rejected pre-wire
- **WHEN** a caller passes an unknown query parameter or `limit: 0`
- **THEN** validation fails with `INVALID_INPUT` before any network request
