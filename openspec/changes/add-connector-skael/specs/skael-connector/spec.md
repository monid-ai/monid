# skael-connector (delta)

## ADDED Requirements

### Requirement: Skael provider definition
The skael provider SHALL declare name `skael`, `request.baseUrl`
`https://api.skael.de`, auth `presets.auth.bearer()`, timeouts 30 s
request / 120 s run / 1 s poll, and one credit pool `default` labelled
"Skael credits".

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly four skael endpoints exist, each a `POST` under
  `https://api.skael.de/api/enrichments/`: `search_company`,
  `autocomplete_company`, `get_company` and `verify_email`, and all four
  reference the same `lifecycle.start` and `lifecycle.poll` fn entries

### Requirement: Async submit and long-poll read
`lifecycle.start` SHALL send the caller's body with `async: true` and an
`Idempotency-Key` of `{runId}:submit`. `lifecycle.poll` SHALL read
`GET /api/enrichments/{id}?wait=true&wait_time=10`.

#### Scenario: Status handling
- **WHEN** the read answers 202 or a status other than completed or
  failed
- **THEN** the run keeps polling
- **WHEN** the read answers 408, 429 or 5xx
- **THEN** the run keeps polling, after `Retry-After` when present
- **WHEN** the read answers `status: failed` with 200 or 422
- **THEN** the run completes as a 422 provider error with zero usage

### Requirement: The receipt settles every run
Every endpoint SHALL be a leaf `PER_UNIT` model in `CREDIT` units at 1
`default` credit per unit, counted from the read's `credits_cost`, which
`usage.consolidate` SHALL also claim and remove from the output.

#### Scenario: A free miss settles zero
- **WHEN** a search page is empty or a company is unknown
  (`credits_cost: 0`)
- **THEN** usage is `{credits: {}, evidence: {CREDIT: 0}}`

#### Scenario: A hit settles the receipt
- **WHEN** a search page returns companies with `credits_cost: 10`
- **THEN** usage is `{credits: {default: 10}, evidence: {CREDIT: 10}}`

### Requirement: Estimates are the published ceilings
`usage.estimate` SHALL return 10 credits for `search_company` and
`get_company`, 1 for `autocomplete_company` and 3 for `verify_email`
(OpenAPI `x-credits`, read 2026-12-26).

### Requirement: Faithful strict input mirror
Each body SHALL be strict. `search_company` SHALL NOT expose the filters
Skael documents as unavailable (`register_type`, `state`,
`has_financials`) nor the transport knobs `async`, `wait_time`,
`callback_url` and `custom_vars`. Fields the OpenAPI document declares
nullable (`query`, `cursor` and the string and enum filters) SHALL accept
`null`, and `filters.postal_code` SHALL accept a five-digit string or an
integer 0 to 99999, as Skael documents.

#### Scenario: Unavailable or malformed input is rejected
- **WHEN** a search sets `filters.register_type`, `filters.state`, a
  four-digit `filters.postal_code`, `filters.status: "liquidation"`,
  `per_page: 101` or `async`
- **THEN** the run fails INVALID_INPUT before any request
