# searchapi-connector (delta)

## ADDED Requirements

### Requirement: SearchApi provider definition
The searchapi provider SHALL declare name `searchapi`, `request.baseUrl`
`https://www.searchapi.io/api/v1`, auth `presets.auth.bearer()`, a single
`default` credit pool labelled "SearchApi searches", and a provider-level
`output.fromError` that reads `error`, then `message`, from the error body.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly these 16 ids exist under `searchapi`: `google/search`,
  `google/ai-mode`, `google/news`, `google/maps`, `google/maps/reviews`,
  `google/local`, `google/shopping`, `google/scholar`, `google/trends`,
  `google/ads-transparency`, `bing/search`, `youtube/search`,
  `youtube/video`, `youtube/transcript`, `amazon/search`,
  `instagram/profile`

### Requirement: Engine pinned per endpoint
Each endpoint SHALL send `GET /search` with its own `engine` value added by
`input.toRequest`, and its query schema SHALL be strict, so `engine` and
unknown keys from the caller are rejected as `INVALID_INPUT`.

#### Scenario: Caller sets engine
- **WHEN** a `searchapi#google/search` run passes `engine: "bing"`
- **THEN** the run is rejected with `INVALID_INPUT`

### Requirement: Per-call billing
Every endpoint SHALL consume 1 `default` credit per 2xx call, including a
200 whose body carries an `error` string instead of results (the vendor
bills that search). A non-2xx SHALL settle at zero.

#### Scenario: Happy settle
- **WHEN** a `searchapi#google/search` run returns 200 with results
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`

#### Scenario: No results
- **WHEN** a `searchapi#google/search` run returns 200 with `error`
  "Google didn't return any results."
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`

#### Scenario: Provider error
- **WHEN** a run returns 401 `{error: "Invalid API key."}`
- **THEN** usage is `{credits: {}, evidence: {}}` and the message is
  "Invalid API key."
