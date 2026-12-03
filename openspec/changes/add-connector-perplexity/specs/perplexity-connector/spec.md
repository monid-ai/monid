# perplexity-connector (delta)

## ADDED Requirements

### Requirement: Perplexity provider definition
The perplexity provider SHALL declare name `perplexity`,
`request.baseUrl` `https://api.perplexity.ai`, auth
`presets.auth.bearer()`, timeouts 30 s / 30 s, one credit pool `default`
labelled "US dollars", and NO `usage.consolidate` (responses carry no
usage receipt).

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly one perplexity endpoint exists: `perplexity#search`,
  `POST https://api.perplexity.ai/search`

### Requirement: Per-search billing keyed by search type
`perplexity#search` SHALL be a COMPOSITE of a `web` PER_UNIT component
(0.005 `default`) and a `fast` PER_UNIT component (0.001 `default`),
counted under the request's `search_type`, which defaults to `web` at
the binding. The count SHALL be 1 for a 200 whose `results` is
non-empty and 0 otherwise. A `query` array SHALL count once.

#### Scenario: A web search bills 0.005
- **WHEN** `POST /search` without `search_type` returns 200 with results
- **THEN** usage is `{credits: {default: 0.005}, evidence: {web: 1}}`

#### Scenario: A fast search bills 0.001
- **WHEN** `POST /search` with `search_type: "fast"` returns 200 with
  results
- **THEN** usage is `{credits: {default: 0.001}, evidence: {fast: 1}}`

#### Scenario: A query array is one search
- **WHEN** `POST /search` with a `query` array of two queries returns 200
  with results
- **THEN** usage is `{credits: {default: 0.005}, evidence: {web: 1}}`

#### Scenario: An empty search is free
- **WHEN** `POST /search` returns 200 with `results: []`
- **THEN** usage is `{credits: {}, evidence: {web: 0}}`

#### Scenario: Errors are free
- **WHEN** the vendor answers 401
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}` and the vendor envelope
  `{error: {message, type, code}}` as output

### Requirement: Faithful strict input mirror
The body SHALL mirror the Search API reference
(https://docs.perplexity.ai/api-reference/search-post) with `query`
required (a 1 to 8192 character string, or an array of 1 to 5 such
strings) and every other documented field optional (including
`max_tokens_per_page` 1 to 1,000,000, `latitude` -90 to 90, and
`longitude` -180 to 180), except that `search_type` SHALL accept only
`web` and `fast` and `max_results` SHALL be 1 to 20. The body SHALL be
strict: an unknown key fails INVALID_INPUT before any request.

#### Scenario: Unsupported or undocumented input is rejected
- **WHEN** the body sets `search_type: "people"`, `max_results: 21`,
  `max_tokens`, `max_tokens_per_page: 0`, `latitude: 91`, or
  `longitude: 181`
- **THEN** the run fails INVALID_INPUT

### Requirement: No query parameters
The endpoint SHALL declare an empty strict `queryParams`, so a query
parameter fails INVALID_INPUT before any request.

#### Scenario: A query parameter is rejected
- **WHEN** the input carries any `queryParams` entry
- **THEN** the run fails INVALID_INPUT and no request is sent

### Requirement: Input formats
`snapshot_as_of` SHALL be an RFC 3339 date-time with an upper-case `T`
and either `Z` or a numeric offset. `country` and each `search_language_filter` entry SHALL be two
letters. The date filters SHALL use a four-digit year. The month (1 to
12) and day (1 to 31) SHALL each have one or two digits.

#### Scenario: A malformed format is rejected
- **WHEN** the body sets `snapshot_as_of: "2026-11-01"`, `country: "12"`,
  or `search_after_date_filter: "13/01/2026"`
- **THEN** the run fails INVALID_INPUT and no request is sent

### Requirement: Cross-field rules in notes
The endpoint notes SHALL state each documented cross-field rule:
`snapshot_as_of` is not combined with `search_recency_filter`, the
publication date filters or the last-updated filters, and
`search_recency_filter` is not combined with `search_after_date_filter`
or `search_before_date_filter`.

#### Scenario: Notes carry the rules
- **WHEN** the bundle is compiled
- **THEN** `meta.notes` of `perplexity#search` holds both rules
