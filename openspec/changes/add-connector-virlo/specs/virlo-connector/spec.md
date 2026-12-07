# virlo-connector (delta)

## ADDED Requirements

### Requirement: Virlo provider definition

The virlo provider SHALL declare name `virlo`, `request.baseUrl`
`https://api.virlo.ai`, auth `presets.auth.bearer()`, timeouts 60 s
request / 75 s run, and credit pool `default` ("Virlo credits"). It SHALL
NOT declare a lifecycle, a `usage.consolidate` or an output hook.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 15 `virlo#...` docs exist, each with a `request.url`
  beginning `https://api.virlo.ai/v1/` and the same `auth.inject` fn key
- **AND** no doc carries `usage.consolidate`
- **AND** only `virlo#v1/agents` carries a lifecycle (start, poll, stop),
  with timeouts 60 s request / 60 min run / 30 s poll; every other doc
  runs 60 s request / 75 s run

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** a flat read or a search, or the agent job's create call,
  receives a 4xx or 5xx from the vendor
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is the vendor's body
- **WHEN** the status lookup of an agent that was already created
  answers a non-2xx (408, 429, 5xx, or 401, 403, 404)
- **THEN** the run stays alive and is not settled at zero; a lookup that
  never recovers ends in stop, which is UNRESOLVED when the agent cannot
  be read

### Requirement: Rates

Each endpoint SHALL bill the rate in the proposal's table against the
`default` pool.

#### Scenario: A flat read

- **WHEN** any of the twelve GET endpoints answers 200
- **THEN** usage is `{credits: {default: N}, evidence: {CALL: 1}}` with N
  from the table

#### Scenario: A library search page

- **WHEN** `virlo#v1/search/videos` answers 200 with at least one video
  or slideshow, or `virlo#v1/search/creators` with at least one creator
- **THEN** usage is `{credits: {default: 5}, evidence: {RESULT: 1}}`
- **WHEN** either answers 200 with none
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A research agent run

- **WHEN** `virlo#v1/agents` completes a finalized run
- **THEN** usage is 50 credits, plus 100 when the created agent reports
  `data_intelligence_enabled: true`
- **WHEN** the run's collection failed
- **THEN** the run settles as a 500 with zero usage
- **WHEN** the run is stopped after the agent was created
- **THEN** the output carries `partial: true` and the run is billed

### Requirement: No per-account surface

Both searches SHALL refuse `scope` (and video search `agent_id`) before
the wire and SHALL send `scope: "virlo_library"` on every request. The
agent job SHALL send `is_recurring: false` on every request and SHALL
refuse `is_recurring`, `cadence`, `autopilot` and `meta_ads_enabled`.

#### Scenario: A caller asks for the account's own research

- **WHEN** a search input body carries `scope` or `agent_id`
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

#### Scenario: A caller asks for a recurring agent

- **WHEN** the agent input body carries `is_recurring` or `cadence`
- **THEN** the run fails with `INVALID_INPUT` and no request is sent
