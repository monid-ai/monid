# dataforb2b-connector (delta)

## ADDED Requirements

### Requirement: DataForB2B provider definition
The dataforb2b provider SHALL declare name `dataforb2b`, `request.baseUrl`
`https://api.dataforb2b.ai`, auth `presets.auth.header("api_key")`, and two
credit pools: `records` (the plan's monthly volume) and `contact_usd`
(contact credits, in US dollars). It SHALL declare a provider-level
`output.fromError` that normalizes the `{detail}` envelope (a string, an
object with `error`, or a list of field errors) into
`{message, error_code?, raw}`.

#### Scenario: Vendor non-2xx is zero-billed data
- **WHEN** any endpoint receives a 402
  `{detail: {error: "Insufficient credits", ...}}` or a 404
  `{detail: "Profile not found"}`
- **THEN** `isProviderError` is true and usage is `{credits: {}, evidence: {}}`

### Requirement: The receipt bills records
Every successful response carries `credits_used`, the records charged. The
provider SHALL declare `usage.consolidate` claiming it as the `records` pool
and plucking it out of the output. Each endpoint SHALL model the published
card as whole-unit `PER_UNIT` lines so the derived fold cross-checks the
receipt.

#### Scenario: Card and receipt agree
- **WHEN** a people search returns 2 results with `credits_used` 2
- **THEN** usage is `{credits: {records: 2}, evidence: {RESULT: 2}}` and the
  output carries no `credits_used`

#### Scenario: An account on an earlier card
- **WHEN** a search returns 2 results with `credits_used` 1.5
- **THEN** 1.5 records are billed and `usage.mismatch.derived` is
  `{records: 2}`

#### Scenario: An empty search settles zero
- **WHEN** a search returns no results with `credits_used` 0
- **THEN** no credits are billed

### Requirement: Searches price one record per result
`search/people` SHALL require `count` (1-5000) and `search/companies` SHALL
require `count` (1-1000). The estimate SHALL count `count`; the evidence
SHALL count the returned `results`. Both SHALL accept `and`, `or` and `not`
groups nested at any depth, and SHALL reject an operator the search does not
document.

#### Scenario: Estimate follows the count
- **WHEN** a people search is estimated with `count` 10
- **THEN** the estimate is 10 records

#### Scenario: The grammar holds below the first level
- **WHEN** a group nested two levels down holds an unknown operator
- **THEN** the run is rejected with `INVALID_INPUT` before any request

### Requirement: Enrichment bills only what it found, on two balances
`enrich/profile` SHALL reject a body with no `enrich_*` flag set to true.
The estimate SHALL count every requested item (profile 1 record, work email
1 record, personal email $0.03, mobile number $0.15; `enrich_github` implies
the profile); the evidence SHALL count only the items returned non-null.
Because `credits_used` omits contact credits, the endpoint SHALL claim it
only when neither a personal email nor a mobile number came back.

#### Scenario: Contact credits are billed beside the records
- **WHEN** profile, work email, personal email and phone all come back, with
  `credits_used` 2
- **THEN** usage credits are `{records: 2, contact_usd: 0.18}`

#### Scenario: Misses are free
- **WHEN** the same four items are requested and only the profile and work
  email come back, with `credits_used` 2
- **THEN** usage is `{credits: {records: 2}, evidence: {profile: 1,
  work_email: 1}}`
