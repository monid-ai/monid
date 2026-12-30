# findspacemobile-connector (delta)

## ADDED Requirements

### Requirement: FindSpaceMobile provider definition

The findspacemobile provider SHALL declare name `findspacemobile`,
`request.baseUrl` `https://findspacemobile.com/api/monid/v1`, auth
`presets.auth.bearer()`, timeouts 30 s request / 30 s run, and credit
pool `default` ("US dollars"). The provider SHALL NOT declare a
lifecycle, `usage.consolidate`, `input.toRequest`, or
`output.fromResponse`.

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 401 `{error, code}`
- **THEN** `isProviderError` is true, usage is `{credits: {}, evidence: {}}`,
  and the body passes through untouched

### Requirement: Filings search is a flat paid call

`findspacemobile#filings` SHALL declare PER_CALL at $0.01. Query
params SHALL include optional `query`, `company`, `dateFrom`,
`dateTo`, `page`, and `pageSize` with `pageSize` maximum 25. Binding
defaults SHALL be `page` 1 and `pageSize` 25.

#### Scenario: An empty page still bills the search

- **WHEN** search returns `results: []` with HTTP 200
- **THEN** usage is `{credits: {default: 0.01}, evidence: {CALL: 1}}`

### Requirement: Filing reads bill only when stored text exists

`findspacemobile#filings/{id}` SHALL declare PER_UNIT RESULT at $0.03.
Evidence SHALL count 1 when the 2xx body has `hasStoredText: true`
and 0 otherwise. The response SHALL signal missing text with
`hasStoredText: false` and `textUnavailable: true`. Stored text SHALL
be paginated with `page` and `pageSize`.

#### Scenario: A filing with stored text bills $0.03

- **WHEN** get-filing returns `hasStoredText: true` and a `text` string
- **THEN** usage is `{credits: {default: 0.03}, evidence: {RESULT: 1}}`

#### Scenario: A filing with no stored text bills zero

- **WHEN** get-filing returns `hasStoredText: false`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: Regulatory profile is a flat paid call

`findspacemobile#profiles` SHALL declare PER_CALL at $0.05 and accept
optional `company` and `system` query params. A 2xx body SHALL carry
`fcc`, `itu`, `countryApprovals`, and `spectrum`.

#### Scenario: A profile bills $0.05

- **WHEN** the profile endpoint returns HTTP 200
- **THEN** usage is `{credits: {default: 0.05}, evidence: {CALL: 1}}`
