# newscatcher-connector (delta)

## ADDED Requirements

### Requirement: NewsCatcher provider definition

The newscatcher provider SHALL declare name `newscatcher`,
`request.baseUrl` `https://api.newscatcherapi.com`, auth
`presets.auth.header("x-api-key")`, timeouts 60 s request / 75 s run,
credit pool `default` ("NewsCatcher credits"), and one `input.toRequest`
that joins array query values with commas. It SHALL NOT declare a
lifecycle, a `usage.consolidate`, a provider-level `usage.estimate` or
`usage.evidence`, an `output.fromResponse`, an `output.fromError`, or any
static request header.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 1 `newscatcher#...` doc exists, a GET with
  `request.url` `https://api.newscatcherapi.com/news-api/search`,
  `timeouts.requestMs` 60000 and `timeouts.runMs` 75000, category
  `news-search`, and the provider's `input.toRequest`
- **AND** it carries no `usage.consolidate`, `output.fromResponse`,
  `output.fromError`, lifecycle, or `request.headers`

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** the search receives a 401, 403, 422 or 429 from the vendor
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is the vendor's body
  unchanged

### Requirement: The identity is the vendor's prefixed path

The endpoint's identity SHALL derive from `request.path`, with no
explicit `endpoint`.

#### Scenario: The one id

- **WHEN** the bundle compiles
- **THEN** the only newscatcher id is `newscatcher#news-api/search`, and
  it is in `connectors/ids.lock.json`

### Requirement: Search is priced by effort

`newscatcher#news-api/search` SHALL be `PER_UNIT·CREDIT` consuming 1
credit per unit, and its estimate and evidence SHALL count 1, 5 or 10
units for `effort` low, medium or high. The binding SHALL default
`effort` to `medium`. The evidence SHALL read the requested `effort`, as
the vendor charges the effort asked for, and SHALL NOT read the `effort`
the response reports.

#### Scenario: The estimate follows the requested effort

- **WHEN** a search is estimated with `effort` low, medium, high, or
  unset
- **THEN** the estimate is 1, 5, 10, or 5 credits

#### Scenario: An empty success is charged

- **GIVEN** a 2xx search response with no results
- **WHEN** the run settles
- **THEN** usage counts the draw of the requested effort

#### Scenario: The response's effort is not billed

- **GIVEN** a search requested at `effort` low whose response reports
  `effort` high
- **WHEN** the run settles
- **THEN** usage is `{credits: {default: 1}, evidence: {CREDIT: 1}}`

#### Scenario: The default effort reaches the vendor

- **WHEN** a search runs without `effort`
- **THEN** the wire request carries `effort=medium`

### Requirement: A strict mirror of the live OpenAPI

The input object SHALL be strict and mirror the vendor's OpenAPI (News
API v1.3.14) names, enums and bounds. List filters SHALL be arrays of at
most 100 values, joined to one comma-separated query value by the
provider's `toRequest`, because the vendor refuses a repeated key (HTTP
422). `include` SHALL NOT be mirrored.

#### Scenario: Refused before the wire

- **WHEN** a caller sends an unknown field, `include`, an out-of-range
  `limit` or `min_newsrooms`, a comma-joined string for a list filter, or
  more than 100 list values
- **THEN** the run is INVALID_INPUT and nothing is sent

#### Scenario: One comma-separated key

- **WHEN** a search carries `languages: ["en", "de"]`
- **THEN** the wire URL carries the single key `languages=en%2Cde`
