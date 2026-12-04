# virlo-connector (delta)

## ADDED Requirements

### Requirement: Virlo provider definition

The virlo provider SHALL declare name `virlo`, `request.baseUrl`
`https://api.virlo.ai`, auth `presets.auth.bearer()`, timeouts 60 s
request / 75 s run, and credit pool `default` ("Virlo credits"). It SHALL
NOT declare a lifecycle, a `usage.consolidate` or an output hook.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 7 `virlo#...` docs exist, each with a `request.url`
  beginning `https://api.virlo.ai/v1/`, the same `auth.inject` fn key,
  `timeouts.requestMs` 60000 and `timeouts.runMs` 75000
- **AND** no doc carries `usage.consolidate` or a lifecycle

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 4xx or 5xx from the vendor
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is the vendor's body

### Requirement: Rates

Each endpoint SHALL bill the rate in the proposal's table against the
`default` pool.

#### Scenario: A flat read

- **WHEN** any of the six GET endpoints answers 200
- **THEN** usage is `{credits: {default: N}, evidence: {CALL: 1}}` with N
  from the table

#### Scenario: A library search page

- **WHEN** `virlo#v1/search/videos` answers 200 with at least one video
  or slideshow
- **THEN** usage is `{credits: {default: 5}, evidence: {RESULT: 1}}`
- **WHEN** it answers 200 with none
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: No per-account surface

`virlo#v1/search/videos` SHALL refuse `scope` and `agent_id` before the
wire and SHALL send `scope: "virlo_library"` on every request.

#### Scenario: A caller asks for the account's own research

- **WHEN** the input body carries `scope` or `agent_id`
- **THEN** the run fails with `INVALID_INPUT` and no request is sent
