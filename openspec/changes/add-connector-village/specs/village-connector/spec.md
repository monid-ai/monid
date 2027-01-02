# village-connector (delta)

## ADDED Requirements

### Requirement: Village provider definition

The village provider SHALL declare name `village`, `request.baseUrl`
`https://api.village.ai`, auth `presets.auth.header("secret-key")` (a Village app's secret key, sent alone), timeouts 120 s
request / 120 s run, and one credit pool `default` ("Village credits").
It SHALL NOT declare a lifecycle, a `usage.consolidate`, or an
`output.fromError`.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 17 `village#...` docs exist: `village#v2/people/search`,
  `village#v2/companies/search`, `village#v2/people/enrich`,
  `village#v2/companies/enrich`, `village#v2/people/enrich/emails`,
  `village#v2/people/enrich/by-email`, and under `village#v2/people/`:
  `employees`, `decision-makers`, `hiring-managers`, `recruiters`,
  `founders`, `former-employees`, `students`, `alumni`, `colleagues`,
  `find` and `overlap`
- **AND** each is a POST to `https://api.village.ai/<path>` with the same
  `auth.inject` fn key and no `usage.consolidate`

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 4xx or 5xx from Village
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is Village's body
  unchanged

### Requirement: Global data only

No endpoint SHALL send a request that answers from the shared key
owner's own network or contacts.

#### Scenario: Searches are global

- **WHEN** people or company search runs with any accepted input
- **THEN** the wire body carries `scope: "global"`
- **AND** an input carrying `scope`, `network_filters`, `list_filter`,
  `specific_list_data`, `stream`, or `include_counts` other than
  `global` fails as `INVALID_INPUT` before the wire

#### Scenario: Company warmth is stripped

- **WHEN** company search answers 200
- **THEN** no item of the output's `data` carries `warmth_score` or
  `warmth_label`

#### Scenario: The email lookup skips synced contacts

- **WHEN** the email lookup runs
- **THEN** the wire body carries `search_deeper: true`
- **AND** an input carrying `search_deeper` fails as `INVALID_INPUT`

### Requirement: Billing follows the published price sheet

Each endpoint SHALL settle on the raw response as the price sheet of
2026-12-22 states, with misses free.

#### Scenario: Search results

- **WHEN** a search answers 200 with N items in `data`
- **THEN** usage is `ceil(N / 5)` credits (`RESULT: N`), and 0 when N is 0

#### Scenario: People finders

- **WHEN** a finder answers 200 with N people in `data`
- **THEN** usage is `ceil(N / 5)` credits (`RESULT: N`), and 0 when N is 0
- **AND** an input without `limit`, or with both or neither of the two
  company (or school) identifiers, fails as `INVALID_INPUT`

#### Scenario: Overlap

- **WHEN** the overlap check answers 200
- **THEN** it bills 1 credit when `data.overlapped` is true and 0 when it
  is false

#### Scenario: Priced modes

- **WHEN** person or company enrichment answers 200
- **THEN** it bills 1 credit under `mode: "realtime_only"` and 0 under
  `mode: "cached_only"`
- **AND** `mode` is required and `cached_first` fails as `INVALID_INPUT`

#### Scenario: Reverse lookup

- **WHEN** the reverse lookup answers 200
- **THEN** it bills `person: 1, realtime_profile: 1` (2 credits) under
  `realtime_only` and 0 under `cached_only`

#### Scenario: Email found

- **WHEN** the email lookup answers 200
- **THEN** it bills 1 credit when `data.email` is a non-empty string and
  0 when it is null
