# sosfinder-connector (delta)

## ADDED Requirements

### Requirement: SOSfinder provider definition
The sosfinder provider SHALL declare name `sosfinder`, `request.baseUrl`
`https://api.sosfinder.com`, auth `presets.auth.header("x-api-key")`, a
single `default` credit pool labelled "SOSfinder lookups", categories
`government-data` and `company-enrichment`, and a provider-level
`output.fromError` that reads `error` from the error envelope.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `sosfinder#search`, `sosfinder#ucc/search`, and
  `sosfinder#ucc/states` exist

### Requirement: Billing follows SOSfinder's charge policy
`sosfinder#search` and `sosfinder#ucc/search` SHALL be leaf `PER_UNIT`
(`RESULT`, 1 `default` credit), estimated at 1, with a `usage.evidence`
that counts 1 for an answered lookup and 0 for one SOSfinder does not
charge, in the vendor's order: a truthy `ErrorMessage` counts 1 only when
it reads as a caller error; truthy `maintenance` or `blocked` count 0;
any non-empty `bestMatch` / `results` / `data` / `similarResults` counts
1; `success: false` with an error counts 1 only for a no-match or caller
error and 0 otherwise; anything else counts 1. Both evidence fns SHALL
compile to one fnTable entry. `sosfinder#ucc/states` SHALL be `FREE`.

#### Scenario: Answered lookup
- **WHEN** a `sosfinder#search` run returns 200 with records
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`

#### Scenario: Genuine no-match
- **WHEN** a run returns 200 with `success: false` and an `error` saying
  no matching entity was found
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`

#### Scenario: Blocked or failed registry
- **WHEN** a run returns 200 with `blocked: true`, `maintenance: true`,
  or an error worded as a failure ("failed", "timed out", "could not", …)
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Errors are free
- **WHEN** the vendor answers 401
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}` and `message` taken from `error`

### Requirement: Faithful, strict inputs
Each endpoint's query params SHALL be `.strict()`. `search` requires
`state` and `business_name`, with optional `by`. `ucc/search` requires
`state` and `value`, with optional `by` (debtor | securedParty |
fileNumber), `debtor_type` (organization | individual), `limit`
(integer 1-100), and `include_lapsed` (boolean).

#### Scenario: Unknown or out-of-range input
- **WHEN** `ucc/search` is called with `limit: 101` or an unknown key
- **THEN** the run is rejected with `INVALID_INPUT` before the wire
