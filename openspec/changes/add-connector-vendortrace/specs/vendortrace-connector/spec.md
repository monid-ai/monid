# vendortrace-connector (delta)

## ADDED Requirements

### Requirement: VendorTrace provider definition
The vendortrace provider SHALL declare name `vendortrace`,
`request.baseUrl` `https://vendortrace.dev`, auth
`presets.auth.bearer()`, one credit pool `default` ("US dollars"), and
a provider-level `usage.model` of PER_UNIT `RESULT` at 0.02 (one
non-empty page). `usage.estimate` SHALL count one RESULT for a PER_UNIT
doc and nothing for a FREE doc. `usage.evidence` SHALL count one RESULT
when the raw response's `meta.credits_used` is above zero and zero
otherwise, including when the field is absent. `usage.consolidate`
SHALL return `meta.usd_cost` as the `default` claim when it is a number
and SHALL remove `meta.usd_cost`, `meta.credits_used` and
`meta.balance_usd` from the output, leaving the rest of `meta` intact.

#### Scenario: A non-empty page consumes $0.02
- **WHEN** `GET /v1/discover` returns 200 with at least one company and
  `meta.credits_used: 40`, `meta.usd_cost: 0.02`
- **THEN** usage is `{credits: {default: 0.02}, evidence: {RESULT: 1}}`
- **AND** the output carries `companies` and `total_matches` and no
  receipt field

#### Scenario: An empty page is free
- **WHEN** `GET /v1/discover` returns 200 with `companies: []` and
  `meta.credits_used: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A response without a balance still settles
- **WHEN** `GET /v1/changes` answers the "no history" page, whose
  `meta` carries `credits_used: 0` and `usd_cost: 0.0` and no
  `balance_usd`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`
- **AND** `meta.note` rides through

#### Scenario: A 200 without a receipt settles at zero
- **WHEN** a 200 body has no `meta`, or a `meta` without
  `credits_used` and `usd_cost`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`
- **AND** the output is the body without `meta.balance_usd`

#### Scenario: A 401 is data, zero usage
- **WHEN** any endpoint is called with an invalid API key
- **THEN** the run completes as HTTP 401, `isProviderError` true,
  usage `{credits: {}, evidence: {}}`, and the vendor envelope
  `{detail}` rides through

### Requirement: Only a complete company lookup is billed
`vendortrace#v1/stack` (`GET /v1/stack`, `company-enrichment`) SHALL
override the model with PER_UNIT `RESULT` at 0.0005 and declare
timeouts 60 s / 60 s. A response the API did not charge for SHALL
complete as data and settle at zero.

#### Scenario: A complete lookup consumes $0.0005
- **WHEN** `GET /v1/stack` returns 200 with `meta.credits_used: 1` and
  `meta.usd_cost: 0.0005`
- **THEN** usage is `{credits: {default: 0.0005}, evidence: {RESULT: 1}}`

#### Scenario: A partial read is free
- **WHEN** `GET /v1/stack` returns 200 with
  `meta.billing_note: "partial_result_not_charged"` and
  `meta.credits_used: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`
- **AND** `meta.billing_note` rides through

#### Scenario: A domain that does not resolve is free
- **WHEN** `GET /v1/stack` returns 200 with `resolved: false` and
  `meta.credits_used: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A stored repeat is free
- **WHEN** `GET /v1/stack` returns 200 with
  `meta.billing_note: "repeat_lookup_within_window"` and
  `meta.credits_used: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A 422 or a 402 is data, zero usage
- **WHEN** `GET /v1/stack` answers 422 (invalid domain) or 402
  (insufficient prepaid balance)
- **THEN** the run completes with `isProviderError` true and usage
  `{credits: {}, evidence: {}}`

### Requirement: Stack input and the topics wire form
Stack input SHALL be strict query params: `domain` required (non-empty
string); `topics`, `view` (`full` | `brief`), `refresh` (boolean) and
`include_subprocessors` (boolean) optional. `topics` SHALL be an object
of topic name to phrase array with at most 8 topics, names matching
`^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$`, 1-10 phrases per topic and 2-40
characters per phrase. `input.toRequest` SHALL send `topics` as one
JSON-text query value and pass every other field through. `share`
SHALL NOT be exposed.

#### Scenario: Topics ride the query as JSON text
- **WHEN** stack is called with `topics: {"expansion": ["second
  location", "new facility"], "hiring": ["now hiring"]}`
- **THEN** the request query carries `topics=` followed by the
  URL-encoded JSON text of that object
- **AND** the output carries `topic_evidence` unchanged

#### Scenario: Topic limits are enforced before the wire
- **WHEN** stack is called with 9 topics, an empty phrase array, 11
  phrases, a 1-character or 41-character phrase, a topic name with a
  space, or `topics` as a string
- **THEN** the run fails INVALID_INPUT

#### Scenario: Domain is required
- **WHEN** stack is called without `domain`
- **THEN** the run fails INVALID_INPUT

### Requirement: Five index endpoints
The connector SHALL provide `GET /v1/changes` (`vendortrace#v1/changes`,
`company-news` + `company-enrichment`), `GET /v1/discover`
(`vendortrace#v1/discover`, `company-enrichment`),
`GET /v1/discover/count` (`vendortrace#v1/discover/count`,
`company-enrichment`, FREE), `GET /v1/funding`
(`vendortrace#v1/funding`, `funding-data`) and `GET /v1/launches`
(`vendortrace#v1/launches`, `company-news`). Each SHALL take strict
query params that mirror the API's own names, bounds and enums; every
filter is optional. Count SHALL take the discover filters without
`limit` and `offset`.

#### Scenario: A count is free
- **WHEN** `GET /v1/discover/count` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}` and the output
  carries `total_matches`

#### Scenario: An unknown filter is rejected
- **WHEN** discover is called with a filter name the API does not have
- **THEN** the run fails INVALID_INPUT
