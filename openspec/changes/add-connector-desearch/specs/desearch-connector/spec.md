# desearch-connector (delta)

## ADDED Requirements

### Requirement: Desearch provider definition
The desearch provider SHALL declare name `desearch`, `request.baseUrl`
`https://api.desearch.ai`, auth `presets.auth.header("Authorization")`
(the raw key, no `Bearer` prefix), a single `default` credit pool
labelled "US dollars", a provider-level `usage.consolidate` that claims
`cost_usd` from a JSON object body and removes `cost_usd`,
`usage_count`, `service` and `currency` from it, and a provider-level
`output.fromError` that reads `detail` (string or a list of `{msg}`),
then `error`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `desearch#twitter`, `desearch#twitter/post`,
  `desearch#web`, `desearch#web/extract` and `desearch#reddit/search`
  exist

### Requirement: Rates from the vendor's published card
Each endpoint SHALL pin its dollar rate from
https://api.desearch.ai/pricing.json (read 2026-12-08): X posts
$0.00015 each, web search $0.001, extract $0.0005 per page plus $0.001
with `js=true`, Reddit search $0.00207 per call.

#### Scenario: X search counts unique posts with a 10-post minimum
- **WHEN** a `desearch#twitter` run returns 12 posts of which 11 have
  distinct ids
- **THEN** evidence is `{RESULT: 11}`
- **WHEN** it returns 0 or 2 posts
- **THEN** evidence is `{RESULT: 10}`

#### Scenario: Object body claim wins
- **WHEN** a `desearch#web` run returns 200 with non-empty `data` and
  `cost_usd: 0.001`
- **THEN** usage is `{credits: {default: 0.001}, evidence: {RESULT: 1}}`
  and the output is `{data}` only

#### Scenario: Empty web search is free
- **WHEN** a `desearch#web` run returns 200 with `data: []`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Extract with browser rendering
- **WHEN** a `desearch#web/extract` run has `js: "true"`
- **THEN** evidence is `{page: 1, js_render: 1}` and credits total
  $0.0015

### Requirement: Vendor errors are data
A non-2xx answer SHALL settle zero usage and surface the vendor's
message.

#### Scenario: Invalid key
- **WHEN** a run gets 401 `{detail: "Invalid API key"}`
- **THEN** usage is `{credits: {}, evidence: {}}` and the output is
  `{message: "Invalid API key", raw: {detail: "Invalid API key"}}`
