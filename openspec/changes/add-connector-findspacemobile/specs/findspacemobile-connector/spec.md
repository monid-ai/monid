# findspacemobile-connector (delta)

## ADDED Requirements

### Requirement: FindSpaceMobile provider definition

The findspacemobile provider SHALL declare name `findspacemobile`,
`request.baseUrl` `https://findspacemobile.com/api/monid/v1`, auth
`presets.auth.header("X-API-Key")`, timeouts 30 s request / 30 s run,
and credit pool `default` ("US dollars"). The provider SHALL NOT
declare a lifecycle, `usage.consolidate`, `input.toRequest`, or
`output.fromResponse`.

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 401 `{apiVersion, error}`
- **THEN** `isProviderError` is true, usage is `{credits: {}, evidence: {}}`,
  and the body passes through untouched

### Requirement: Filings search is a flat paid call

`findspacemobile#fcc-filings` SHALL declare PER_CALL at $0.01. Query
params SHALL include optional `query`, `company`, `filer`, `source`,
`filed_from`, `filed_to`, `include_public_comments`, `limit`, and
`offset` with `limit` maximum 25. Binding defaults SHALL be `company`
`tracked`, `include_public_comments` false, `limit` 10, and `offset` 0.

#### Scenario: An empty page still bills the search

- **WHEN** search returns `filings: []` with HTTP 200
- **THEN** usage is `{credits: {default: 0.01}, evidence: {CALL: 1}}`

### Requirement: Filing reads bill only when stored text exists

`findspacemobile#fcc-filing` SHALL declare PER_UNIT RESULT at $0.03.
Evidence SHALL count 1 when the 2xx body has `hasStoredText: true` and
`billable: true`, and 0 otherwise. The response SHALL signal missing
text with `hasStoredText: false`, `billable: false`, `resultCount: 0`,
and `documentText: ""`. Stored text SHALL be paged with `text_offset`
and `text_limit`. The filing id SHALL be a required query parameter.

#### Scenario: A filing with stored text bills $0.03

- **WHEN** get-filing returns `hasStoredText: true`, `billable: true`,
  and a `documentText` string
- **THEN** usage is `{credits: {default: 0.03}, evidence: {RESULT: 1}}`

#### Scenario: A filing with no stored text bills zero

- **WHEN** get-filing returns `hasStoredText: false` and `billable: false`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: Regulatory profile is a flat paid call

`findspacemobile#regulatory-profile` SHALL declare PER_CALL at $0.05
and accept optional `company`, `system`, `limit`, and `offset` query
params. A 2xx body SHALL carry `fccFilings`, `ituFilings`,
`countryApprovals`, and `spectrumHoldings`.

#### Scenario: A profile bills $0.05

- **WHEN** the profile endpoint returns HTTP 200
- **THEN** usage is `{credits: {default: 0.05}, evidence: {CALL: 1}}`
