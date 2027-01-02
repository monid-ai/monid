# fcc-filing-alerts-connector (delta)

## ADDED Requirements

### Requirement: FCC Filing Alerts provider definition

The fcc-filing-alerts provider SHALL declare name `fcc-filing-alerts`,
`request.baseUrl` `https://fccfilingalerts.com/api/monid/v1`, auth
`presets.auth.header("X-API-Key")`, timeouts 30 s request / 30 s run,
and credit pool `default` ("US dollars"). The provider SHALL NOT
declare a lifecycle, `usage.consolidate`, `input.toRequest`, or
`output.fromResponse`.

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 401 `{apiVersion, error}`
- **THEN** `isProviderError` is true, usage is `{credits: {}, evidence: {}}`,
  and the body passes through untouched

#### Scenario: Catalog surface

- **WHEN** the bundle is compiled
- **THEN** exactly `fcc-filing-alerts#filings/search` and
  `fcc-filing-alerts#filings/{id}` exist

### Requirement: Filings search is a flat paid call

`fcc-filing-alerts#filings/search` SHALL declare PER_CALL at $0.01.
Query params SHALL include optional `query`, `company`, `docket`,
`filer`, `source`, `filed_from`, `filed_to`, `include_public_comments`,
`limit`, and `offset` with `limit` maximum 25. Binding defaults SHALL
be `include_public_comments` false, `limit` 10, and `offset` 0.

#### Scenario: An empty page still bills the search

- **WHEN** search returns `filings: []` with HTTP 200
- **THEN** usage is `{credits: {default: 0.01}, evidence: {CALL: 1}}`

### Requirement: Filing reads bill only when stored text exists

`fcc-filing-alerts#filings/{id}` SHALL declare PER_UNIT RESULT at $0.03.
Evidence SHALL count 1 when the 2xx body has `hasStoredText: true` and
`billable: true`, and 0 otherwise. The response SHALL signal missing
text with `hasStoredText: false`, `billable: false`, `resultCount: 0`,
and `documentText: ""`. Stored text SHALL be paged with `text_offset`
and `text_limit`. The filing id SHALL be a required path parameter.

#### Scenario: A filing with stored text bills $0.03

- **WHEN** get-filing returns `hasStoredText: true`, `billable: true`,
  and a `documentText` string
- **THEN** usage is `{credits: {default: 0.03}, evidence: {RESULT: 1}}`

#### Scenario: A filing with no stored text bills zero

- **WHEN** get-filing returns `hasStoredText: false` and `billable: false`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Mixed billing flags bill zero

- **WHEN** get-filing returns `hasStoredText: true` and `billable: false`,
  or `hasStoredText: false` and `billable: true`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`
