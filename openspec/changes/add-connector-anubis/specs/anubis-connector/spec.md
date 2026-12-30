# anubis-connector (delta)

## ADDED Requirements

### Requirement: Anubis provider definition
The anubis provider SHALL declare name `anubis`, `request.baseUrl`
`https://api.anubisrouter.com`, auth `presets.auth.bearer()` with the
default `{apiKey}` credential, a single `default` credit pool labelled
"US dollars", a provider-level `usage.consolidate` that plucks
`$.usage.cost` out of the payload as the `default` claim, and a
provider-level `output.fromError` that reads `error.message`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `anubis#v1/chat/completions` and `anubis#v1/models`
  exist, both in the `llm` category

### Requirement: Chat completions billed at the reported cost
`anubis#v1/chat/completions` SHALL POST `/v1/chat/completions` with the
validated body plus `stream: false`. Its usage model SHALL be a leaf
`PER_UNIT` on `CREDIT` consuming 0.000000001 `default` per credit;
`evidence` SHALL count `round(usage.cost × 1e9)`. A 2xx whose body lacks
a numeric, non-negative `usage.cost` SHALL complete as a 502
`missing_cost_receipt` with zero usage.

#### Scenario: Priced success
- **WHEN** the vendor answers 200 with `usage.cost: 0.000198`
- **THEN** usage is
  `{credits: {default: 0.000198}, evidence: {CREDIT: 198000}}` and the
  output's `usage` no longer carries `cost`

#### Scenario: Free model
- **WHEN** the vendor answers 200 with `usage.cost: 0`
- **THEN** usage is `{credits: {}, evidence: {CREDIT: 0}}`

#### Scenario: Missing receipt
- **WHEN** the vendor answers 200 without `usage.cost`
- **THEN** the run completes with httpStatus 502 and
  `{credits: {}, evidence: {}}`

#### Scenario: Errors are free
- **WHEN** the vendor answers 4xx
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}`

### Requirement: Ceiling estimate
The chat estimate SHALL count
`max(120000000, promptBytes × 3500 + max_tokens × 15000)` credits, where
`promptBytes` is the UTF-8 length of `JSON.stringify(messages)`, plus
`JSON.stringify(tools)` and `JSON.stringify(response_format)` when present.

#### Scenario: Small call
- **WHEN** a short prompt asks for 64 tokens
- **THEN** the estimate is `{CREDIT: 120000000}` ($0.12)

### Requirement: Strict, faithful input
The chat body SHALL be strict (unknown keys, including `stream`, fail
INVALID_INPUT) and SHALL require `model`, a non-empty `messages` and an
integer `max_tokens ≥ 1`. Message roles SHALL be `system`, `developer`,
`user`, `assistant` or `tool`; content SHALL be a string, null, or an
array of `text` / `image_url` parts.

### Requirement: Free model list
`anubis#v1/models` SHALL GET `/v1/models` with no input, under a `FREE`
usage model.

#### Scenario: Listing
- **WHEN** the vendor answers 200 with a model list
- **THEN** usage is `{credits: {}, evidence: {}}` and the list is
  returned unchanged
