# serpapi-connector (delta)

## ADDED Requirements

### Requirement: SerpApi provider definition
The `serpapi` provider SHALL declare name `serpapi`, `request.baseUrl`
`https://serpapi.com`, inline `auth.inject` placing `apiKey` into the
`api_key` query parameter, timeouts 30 s / 30 s, one credit pool `default`
labelled "SerpApi searches", and no `usage.consolidate`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly one serpapi endpoint exists: `serpapi#search`,
  `GET https://serpapi.com/search`

### Requirement: Generic engine-agnostic search input
`serpapi#search` SHALL accept `queryParams` with required `engine`
matching `/^[a-z0-9][a-z0-9_-]*$/i`, optional `q`, `output` (`"json"` |
`"md"`), `no_cache` (boolean), and any additional engine-specific scalar
or scalar-array query parameters. Caller-supplied `api_key` (any casing)
and blank keys SHALL be stripped before `auth.inject`, and `source` SHALL
default to `"monid"` when omitted or empty.

#### Scenario: Arbitrary engine parameters pass through
- **WHEN** `queryParams` includes `engine: "google_maps"` and
  engine-specific keys such as `ll` and `num`
- **THEN** those keys are sent on the wire with `source=monid` and the
  configured `api_key`

#### Scenario: Invalid input is rejected before egress
- **WHEN** `engine` is missing, blank, or malformed, `output` is `"html"`,
  a nested object is passed in `queryParams`, or `body` is supplied
- **THEN** the run fails `INVALID_INPUT` before any HTTP request

### Requirement: Flat per-call billing
`serpapi#search` SHALL use `UsageModelKind.PER_CALL` consuming 1 unit of
the `default` pool per 2xx response (including empty result sets) and 0 on
any non-2xx response.

#### Scenario: 2xx bills 1 search; non-2xx bills 0
- **WHEN** `GET /search` returns 200 (JSON or Markdown, with or without
  results)
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`
- **WHEN** `GET /search` returns 400 or 401
- **THEN** the run completes as data with `{credits: {}, evidence: {}}`
