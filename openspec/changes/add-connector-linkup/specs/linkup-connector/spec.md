# linkup-connector (delta)

## ADDED Requirements

### Requirement: Linkup provider definition
The linkup provider SHALL declare name `linkup`, `request.baseUrl`
`https://api.linkup.so/v1`, auth `presets.auth.bearer()`, timeouts 90 s
request / 90 s run, a single `default` credit pool labelled "US dollars",
and neither a `usage.consolidate` (Linkup reports no per-response meter) nor
an `output.fromError`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `linkup#search`, `linkup#fetch` and `linkup#research`
  exist, named "Search", "Fetch" and "Research"
- **AND** `search` and `research` are under `web-search`, `fetch` under
  `web-extraction`

#### Scenario: Shared fns intern
- **WHEN** the bundle is compiled
- **THEN** the three endpoints share one `lifecycle.start` entry, and on each
  endpoint `usage.estimate` and `usage.evidence` are one entry

### Requirement: Search is priced by depth and output type
`linkup#search` SHALL declare a COMPOSITE model with the lines `search`
($0.005), `answer` ($0.006), `deep_search` ($0.05) and `deep_answer`
($0.055), and estimate and evidence SHALL count exactly one of them from
the request: `deep_*` when `depth` is `deep`, `*search` when `outputType`
is `searchResults`, `*answer` otherwise. The binding SHALL default
`depth` to `fast` and `outputType` to `searchResults`.

#### Scenario: Default search
- **WHEN** `linkup#search` runs with only `q` and returns 200
- **THEN** usage is `{credits: {default: 0.005}, evidence: {search: 1}}`

#### Scenario: A search that finds nothing is charged
- **WHEN** Linkup answers 200 with `{"results": []}`
- **THEN** usage is `{credits: {default: 0.005}, evidence: {search: 1}}`

#### Scenario: Deep structured search
- **WHEN** `linkup#search` runs with `depth: "deep"`,
  `outputType: "structured"` and a `structuredOutputSchema`
- **THEN** usage is `{credits: {default: 0.055}, evidence: {deep_answer: 1}}`

### Requirement: Fetch is priced by mode, rendering and schema
`linkup#fetch` SHALL declare a COMPOSITE model with the lines `standard`
($0.001), `standard_render_js` ($0.005), `pro` ($0.005), `pro_render_js`
($0.01) and `structured_output` ($0.001). Estimate and evidence SHALL count
exactly one of the first four from `mode` × `renderJs`, plus
`structured_output` when `schema` is present and not null. The binding SHALL
default `mode` to `standard` and `renderJs` to `false`.

#### Scenario: Default fetch
- **WHEN** `linkup#fetch` runs with only `url` and returns 200
- **THEN** usage is `{credits: {default: 0.001}, evidence: {standard: 1}}`,
  an empty page included

#### Scenario: Pro, rendered, structured
- **WHEN** `linkup#fetch` runs with `mode: "pro"`, `renderJs: true` and a
  `schema`
- **THEN** evidence is `{pro_render_js: 1, structured_output: 1}` and the
  card is $0.011

#### Scenario: A string "true" bills rendering in any letter case
- **WHEN** `linkup#fetch` runs with `renderJs: "TRUE"`, which Linkup renders
- **THEN** usage is
  `{credits: {default: 0.005}, evidence: {standard_render_js: 1}}`

#### Scenario: A string "false" does not bill rendering
- **WHEN** `linkup#fetch` runs with `renderJs: "false"`
- **THEN** usage is `{credits: {default: 0.001}, evidence: {standard: 1}}`

#### Scenario: A page that cannot be read is free
- **WHEN** Linkup answers a fetch with 400
- **THEN** the caller gets Linkup's status and body, and usage is
  `{credits: {}, evidence: {}}`

### Requirement: Research is one task priced by reasoning depth
`linkup#research` SHALL create one task with `POST /research` and read it
with `GET /research/{id}` until it ends, with timeouts 30 s request / 30 min
run / 10 s poll. It SHALL declare a COMPOSITE model with the lines
`research_s` ($0.25), `research_m` ($0.50), `research_l` ($1.50) and
`research_xl` ($2.50), counted from `reasoningDepth`, default `L`. Linkup
charges the task when it is created, so the estimate SHALL be the whole
price.

#### Scenario: A completed task
- **WHEN** a task at `reasoningDepth: "S"` ends `completed`, one that found
  nothing included
- **THEN** usage is `{credits: {default: 0.25}, evidence: {research_s: 1}}`
- **AND** the output is the task without its `id`

#### Scenario: A failed task is free
- **WHEN** Linkup reports the task `failed`
- **THEN** the run completes with 500 `RESEARCH_FAILED`, Linkup's text and
  `providerHttpStatus` 200, and usage is `{credits: {}, evidence: {}}`
- **AND** a WARN names the task and its `reasoningDepth`

#### Scenario: A failed status read does not end a paid task
- **WHEN** a status read is lost in transit or answers 408, 425, 429 or 5xx
- **THEN** the run stays `RUNNING` and reads again after 30 s
- **AND** a WARN has the status, or the cause of a lost read

#### Scenario: A status read refused for good
- **WHEN** a status read answers any other non-2xx, such as 401 or 404
- **THEN** the run completes with 502 `PROVIDER_UNAVAILABLE`, zero usage and
  an ERROR log

### Requirement: Inputs mirror the OpenAPI request bodies
Each `schema/inputs.ts` SHALL mirror its OpenAPI request body as a strict
object. A boolean flag SHALL accept a boolean, or "true" / "false" in any
letter case, and be sent as the boolean. A null `fromDate`, `toDate`,
`structuredOutputSchema` or `schema` SHALL be held, sent and billed as if
absent.

#### Scenario: Bad fields are rejected before the wire
- **WHEN** an endpoint runs with a field the spec does not declare, an enum
  value it does not list, `maxResults` 21, a flag string other than "true" or
  "false", a date on or before 1970-01-01, a `url` that is not http(s), or a
  schema object whose root `type` is not exactly "object"
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

#### Scenario: Combinations Linkup refuses are a free 400
- **WHEN** a body has `tune` with a non-empty `includeDomains`; a `fromDate`
  that is not before `toDate`; `outputType` "structured" without
  `structuredOutputSchema`; `instructions` without `schema`; or a schema as
  text that is not the JSON text of an object with a root of type "object"
- **THEN** the run completes with 400 `{code: "INVALID_INPUT", message}`,
  zero usage, and no request is sent
- **AND** a body with one half of such a combination reaches Linkup when that
  half is valid alone

### Requirement: Refusals of Monid's account read neutrally
When Linkup answers a POST with 401, 402, 403 or 429, the run SHALL complete
with 502 `PROVIDER_UNAVAILABLE`, no Linkup text, Linkup's status as
`providerHttpStatus` and zero usage, and SHALL log an ERROR.

#### Scenario: Out of credits
- **WHEN** Linkup answers a search with 429 `INSUFFICIENT_FUNDS_CREDITS`
- **THEN** the caller gets the neutral 502 and pays nothing

### Requirement: A 2xx without its answer is a free error
When Linkup answers a POST 2xx with a body that is not a JSON object, or a
task creation without an `id`, the run SHALL complete with 502
`INCOMPLETE_ANSWER`, `providerHttpStatus` 200 and zero usage, and SHALL log
an ERROR with the request fields that set the price. A POST lost in transit
SHALL complete the same way without `providerHttpStatus`, and SHALL NOT be
sent again.

#### Scenario: Cut-off JSON
- **WHEN** Linkup answers a search 200 with truncated JSON
- **THEN** the caller gets 502 `INCOMPLETE_ANSWER` and pays nothing

#### Scenario: Cut-off fetch with a schema
- **WHEN** a fetch with a `schema` gets no usable answer
- **THEN** the caller pays nothing
- **AND** the ERROR has `hasSchema: true`, without the schema itself

#### Scenario: The log names the cause of a lost call
- **WHEN** a POST times out, or its connection fails
- **THEN** the ERROR has the error's name and text and whether it timed out,
  and never the key
