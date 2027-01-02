# noise-connector (delta)

## ADDED Requirements

### Requirement: Noise provider definition
The noise provider SHALL declare name `noise`, `request.baseUrl`
`https://api.bringnoise.com`, an `Accept: application/json` header, a no-op
`auth.inject` with an empty, non-strict credential shape (no field),
category `podcasts`, and a provider-level `FREE` usage model. No summary,
description or note states a price.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly fourteen `noise#v1/...` endpoints exist, every one a GET
  on its own vendor path: `transcripts/search`, `transcripts/speakers`,
  `transcripts/episodes/{id}`, `transcripts/summary`, `shows/lookup`,
  `shows/{slug}`, `episodes/{id}`, `discover/shows/{id}/similar`,
  `people`, `people/p/{slug}`, `topics`, `topics/{slug}`, `trends`,
  `trends/{slug}`

#### Scenario: Keyless request
- **WHEN** any noise endpoint runs with no `NOISE_*` variable set
- **THEN** the run does not fail `MISSING_CREDENTIAL` and the request
  egresses with no credential header

### Requirement: Free reads
Every endpoint SHALL settle nothing: the quantities fns are the
compiler-synthesized empty ones and there is no `consolidate`.

#### Scenario: Happy settle
- **WHEN** `noise#v1/transcripts/search` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}` and the output is
  Noise's envelope unchanged

#### Scenario: Provider error
- **WHEN** Noise answers 404 `{success: false, error: "show.not_found"}`
- **THEN** the run reports `isProviderError: true`, the status 404, the
  body as sent, and usage `{credits: {}, evidence: {}}`

### Requirement: Show and episode only
`noise#v1/shows/{slug}` and `noise#v1/episodes/{id}` SHALL return only
`{success, message, error, data: {shows, episodes}}`, with no show
carrying `topFans` and no episode carrying `ratings`, `favoriteIds`,
`shoutoutIds`, `used` or `suggested`, through one shared
`output.fromResponse` (design D3).

#### Scenario: App state and listener-keyed fields stripped
- **WHEN** Noise answers `GET /v1/shows/acquired` with the rest of `World`
  present and those fields non-empty
- **THEN** the output's `data` holds only `shows` and `episodes`, each row
  as sent minus those fields, `ratingAvg` and `ratingCount` kept

### Requirement: Faithful inputs
Every input object SHALL be strict and mirror Noise's OpenAPI spec,
including the bounds its descriptions state. `noise#v1/transcripts/search`
SHALL require `q` at the binding.

#### Scenario: Gate
- **WHEN** a caller sends `limit: 21` or a `q` with fewer than two
  non-space characters to transcript search, `limit: 501` to
  a transcript page, `sort: "popular"` to people, any query parameter to a
  path-only or parameterless endpoint, or an unknown key anywhere
- **THEN** the run fails `INVALID_INPUT` before any request

#### Scenario: No floor beyond the vendor's
- **WHEN** a caller sends `days: 0` to transcript search or a non-ASCII
  initial as `letter` to people
- **THEN** the gate passes it, as Noise does
