# tako-connector (delta)

## ADDED Requirements

### Requirement: Tako provider definition
The tako provider SHALL declare name `tako`, `request.baseUrl`
`https://tako.com/api`, auth `presets.auth.header("X-API-Key")`,
timeouts 75 s / 75 s, and one credit pool `default` ("US dollars"). Its
`usage.consolidate` SHALL pluck `$.usage` from the output and claim
`usage.total_cost_usd` in `default` when it is a number of at least 0,
and claim nothing otherwise. It SHALL declare no `output.fromError`.

#### Scenario: The reported cost settles the call
- **WHEN** a Tako endpoint returns 200 with `usage.total_cost_usd`
  0.015
- **THEN** usage credits are `{default: 0.015}`
- **AND** the output carries no `usage` key

#### Scenario: A $0 receipt is free
- **WHEN** a Tako endpoint returns 200 with `usage.total_cost_usd` 0
- **THEN** usage is `{credits: {}, evidence: {}}`

### Requirement: Monid's account failures answer 503
The provider's `lifecycle.start` SHALL send the declared request once. A
401, a 402, or a 429 whose `error_type` is `BUDGET_EXCEEDED`, SHALL
complete as HTTP 503 with `providerHttpStatus` the real status, the
output `{error_type: "SERVICE_UNAVAILABLE", error_message: "The provider
is temporarily unavailable. Please try again later."}`, and an ERROR log
that names the key, the top-up and the budget.

#### Scenario: Monid's balance is empty
- **WHEN** Tako returns 402
- **THEN** the run completes as HTTP 503, `providerHttpStatus` 402,
  `isProviderError` true, usage `{credits: {}, evidence: {}}`

#### Scenario: Monid's key is refused
- **WHEN** Tako returns 401
- **THEN** the run completes as HTTP 503, `providerHttpStatus` 401, with
  the neutral output and an ERROR log

### Requirement: A 429 or a 503 carries its wait
Any other 429, or a 503, with an object body and a `Retry-After` in
seconds SHALL complete with its status and Tako's body plus
`retryAfterSeconds`, the seconds rounded up. A 529 SHALL be relayed as
sent.

#### Scenario: Retry-After is three seconds
- **WHEN** Tako returns 429 `RATE_LIMIT_EXCEEDED` with `Retry-After: 3`
- **THEN** the run completes as HTTP 429 and the output is Tako's body
  with `retryAfterSeconds: 3`

#### Scenario: A 503 carries its wait, a 529 does not
- **WHEN** Tako returns 503 with `Retry-After: 30`, or 529 with it
- **THEN** the 503's output is Tako's body with `retryAfterSeconds: 30`,
  and the 529's output is Tako's body as sent

### Requirement: Other answers are relayed as sent
Every other answer SHALL complete as Tako sent it. A 2xx without a
receipt SHALL be logged as a WARN.

#### Scenario: A refusal is relayed as sent
- **WHEN** Tako returns 422 `COST_CAP_EXCEEDED`
- **THEN** the output is Tako's body, `quoted_cost_usd` included, and
  usage is `{credits: {}, evidence: {}}`

#### Scenario: A missing receipt is logged
- **WHEN** Tako returns 200 without `usage.total_cost_usd`
- **THEN** the start logs a WARN

### Requirement: Search bills its receipt
`tako#v3/search` SHALL count `call` ($0.007), `deep` ($0.005, at effort
`deep`) and `metered` ($0.00001 units above the base price). Its
evidence SHALL read the charge from `usage.total_cost_usd`. A charge of
0 SHALL count nothing.

#### Scenario: A deep search
- **WHEN** a deep search returns `usage.total_cost_usd` 0.012
- **THEN** evidence is `{call: 1, deep: 1}`

### Requirement: Search without a receipt bills the delivered cards
Without a receipt, the search charge SHALL be the base price plus the
`cost` of every card whose `content.delivery` is `inline` or `url`, in
`cards` or in `results` of `type` `data`, never a web result. Without a
receipt and without any of `cards`, `web_results` or `results`, the
charge SHALL be 0.

#### Scenario: Web results never count
- **WHEN** a search answers without `usage` with three inlined cards
  costing $0.0232 in all and twenty web results with inlined text
- **THEN** it bills $0.007 + $0.0232

### Requirement: Search holds an upper bound
The search estimate SHALL hold `call`, `deep` at effort deep, and in
`metered` `ceil(max_variable_cost_usd × 100000)` when the data source is
present, plus `100 × cards + min(cards × max_rows, 2000 + 20 × cards) ×
160` when `sources.data.include_contents` is true, where cards is
min(`sources.data.count`, 4, or 8 at deep), and without a `count` that
cap.

#### Scenario: A bare query holds the default cap
- **WHEN** the input is `{query}` alone
- **THEN** the estimate is $0.257

#### Scenario: Inlined rows hold at most 4 cards at fast
- **WHEN** `sources` is `{data: {include_contents: true}}`
- **THEN** the estimate is $0.007 + $0.25 + 4 × $0.001 + 80 × $0.0016,
  $0.389

#### Scenario: Deep without a count holds 8 cards
- **WHEN** effort is `deep` and `sources` is
  `{data: {include_contents: true}}`
- **THEN** the estimate is $0.012 + $0.25 + 8 × $0.001 + 160 × $0.0016,
  $0.526

#### Scenario: A web-only search holds the base price
- **WHEN** `sources` is `{web: {}}`
- **THEN** the estimate is $0.007

### Requirement: Search binding defaults reach the wire
A bare `{query}` SHALL send `effort: "fast"` and `sources` with
`data: {include_contents: false, max_rows: 20, max_variable_cost_usd:
0.25}` and `web: {highlights: true}`; `sources.data.count` SHALL be sent
only when the caller sets it. A caller's `sources` SHALL keep only the
keys it sent, with defaults filled in.
`variable_cost`, `zdr`, `sources.tako`, `sources.data.mode`,
`output_settings.force_refresh`, and an empty `sources` object SHALL
fail INVALID_INPUT.

#### Scenario: A bare query sends the defaults
- **WHEN** the input is `{query}` alone
- **THEN** the body sent to Tako carries `effort: "fast"` and both
  sources with their defaults

#### Scenario: A caller's sources keep only their keys
- **WHEN** `sources` is `{data: {include_contents: true}}`
- **THEN** the body sent to Tako carries `sources.data` with its
  defaults filled in and no `web` key

### Requirement: Null reads as absent where Tako allows it
Where Tako's OpenAPI types a request field nullable, the binding SHALL
accept null and treat it as absent: the hold, the body sent to Tako and
the charge SHALL equal those of the same input without the field, the
binding default filling in where there is one. Contents
`max_cost_usd: null`, and null on a field Tako does not type nullable,
SHALL fail INVALID_INPUT.

#### Scenario: A null with a default sends the default
- **WHEN** `sources.data` is `{include_contents: true, max_rows: null}`
- **THEN** the body sent carries `max_rows` 20 and the estimate is $0.389

#### Scenario: A null without a default is not sent
- **WHEN** a search sets `sources.data.count`, `location`,
  `sources.web.category` or `output_settings.flat_results` to null, or
  an export sets `max_rows` or `highlights` to null
- **THEN** the body sent to Tako has no such key

#### Scenario: A required or non-nullable field rejects null
- **WHEN** an export sets `max_cost_usd` to null, or a search sets
  `effort` or `sources.data` to null
- **THEN** the run fails INVALID_INPUT before Tako is called

### Requirement: Contents binding
`tako#v1/contents` SHALL require a non-empty `url` and `max_cost_usd` of
at least 0, default `mode` to `inline`, and accept `quote_only` and
`premium`. `zdr` SHALL fail INVALID_INPUT.

#### Scenario: A bare export sends inline mode
- **WHEN** the input is `{url, max_cost_usd: 0.01}`
- **THEN** the body sent to Tako carries `mode: "inline"`

### Requirement: Contents bills its receipt
`tako#v1/contents` SHALL count `call` ($0.001) and `metered` ($0.00001
units above the base price). Its evidence SHALL read the charge from
`usage.total_cost_usd`; without one, the charge SHALL be the `cost` of
every item in `contents` whose `delivery` is `inline` or `url`. A charge
of 0 SHALL count nothing.

#### Scenario: A quote is free
- **WHEN** the input sets `quote_only` and Tako returns a $0 receipt
- **THEN** usage is `{credits: {}, evidence: {}}`

### Requirement: Contents holds max_cost_usd
The contents estimate SHALL hold nothing with `quote_only`, and
otherwise `call` and `max(0, ceil(max_cost_usd × 100000) − 100)` in
`metered`.

#### Scenario: A cap holds the cap
- **WHEN** `max_cost_usd` is 0.5
- **THEN** the estimate is $0.5

#### Scenario: Over the cap is unbilled
- **WHEN** Tako returns 422 `COST_CAP_EXCEEDED`
- **THEN** usage is `{credits: {}, evidence: {}}` and the output
  carries the quoted price
