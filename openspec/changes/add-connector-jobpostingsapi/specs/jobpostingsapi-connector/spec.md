# jobpostingsapi-connector (delta)

## ADDED Requirements

### Requirement: JobPostings API provider definition
The `jobpostingsapi` provider SHALL declare name `jobpostingsapi`,
`request.baseUrl` `https://api.jobpostingsapi.com`, auth
`presets.auth.header("x-api-key")`, a single native `default` credit pool labelled
`"JobPostings credits"` (https://jobpostingsapi.com/pricing, verified
2026-12-10), a provider-level `usage.evidence` that counts nothing (each
endpoint states its own basis), and a provider-level `output.fromError` reading `msg`, then `message`, then
`error` from error envelopes.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** `jobpostingsapi#v1/jobs/search`, `jobpostingsapi#v1/jobs/detail`,
  `jobpostingsapi#v1/companies/jobs`, and
  `jobpostingsapi#v1/tools/ats-detector` exist

### Requirement: Native-credit, zero-on-empty billing
Endpoints SHALL bill the `default` JobPostings-credit pool as follows:
`v1/jobs/search` is `PER_UNIT` (`Unit.RESULT`) at `1` credit per returned job
(`$.data` length; `limit` required at the endpoint binding, `estimate = limit`);
`v1/jobs/detail` is `PER_UNIT` at
`1` credit per resolved record (non-empty `$.data.id`); `v1/companies/jobs` is
`COMPOSITE` with `jobs` (`1` credit per returned job) and
`refresh_minimum_topup` (`max(0, 5 - delivered)` credits, only when
`refresh === true` and `delivered > 0`); `v1/tools/ats-detector` is `FREE`.
Empty HTTP 200 responses draw `0` credits and non-2xx responses record zero
usage.

#### Scenario: Search settles one credit per returned job
- **WHEN** `jobpostingsapi#v1/jobs/search` returns HTTP 200 with two jobs
- **THEN** usage is `{credits: {default: 2}, evidence: {RESULT: 2}}`

#### Scenario: Company refresh applies the 5-credit minimum
- **WHEN** `jobpostingsapi#v1/companies/jobs` is called with `refresh: true`
  and returns two jobs
- **THEN** usage credits are `{default: 5}` (`jobs: 2`,
  `refresh_minimum_topup: 3`)

#### Scenario: Empty results and ATS detection settle zero credits
- **WHEN** a list endpoint returns HTTP 200 with `data: []` (with or without
  `refresh`), or `jobpostingsapi#v1/tools/ats-detector` returns any HTTP 200
- **THEN** usage credits are `{}`

#### Scenario: Provider errors settle zero credits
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
