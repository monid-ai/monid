# apify-connector (delta)

## ADDED Requirements

### Requirement: fabrikit actors are pure endpoint data on the apify provider
Each of the 6 `apify#fabrikit/*` docs SHALL declare `endpoint` as
`/fabrikit/<slug>`, `request.path` as `/v2/acts/fabrikit~<slug>/runs`, an
input binding over the scaffolded mirror, the scaffolded output schema,
and a `usage.model` whose lines are every event the actor publishes,
pinned at the Business-tier rate. No fabrikit doc SHALL declare a
lifecycle, `input.toRequest`, `output.fromResponse` or
`usage.consolidate`.

#### Scenario: Shared chain settles the derived fold
- **WHEN** any fabrikit doc replays the provider's `run-succeeded` chain
  with its `test-inputs.json` body
- **THEN** it settles 200 with usage equal to the model's fold over its
  `CHAIN_COUNTS` (or `{key: 2}` for single-metered docs), the
  `actor_start` line at 1, and two output rows

### Requirement: Estimates are deduced from the binding
Every fabrikit doc's `maxItems` SHALL carry the actor's verified
published default, and each input-switched add-on SHALL carry the
actor's published default for its switch. The add-on line SHALL appear
in the estimate, at `maxItems`, only when its switch is on.

#### Scenario: Portal Inmobiliario reads detail pages by default
- **WHEN** `apify#fabrikit/portal-inmobiliario-scraper` is estimated with
  `{location: "Providencia"}`
- **THEN** the evidence is
  `{property_result: 50, property_details: 50, actor_start: 1}`

#### Scenario: The add-on is off unless asked for
- **WHEN** `apify#fabrikit/mercadolibre-autos-scraper` is estimated with
  `{make: "Toyota", maxItems: 20}`
- **THEN** the evidence is `{vehicle_result: 20, actor_start: 1}`

### Requirement: Add-on evidence counts charged rows only
An add-on line SHALL settle on the rows that carry the add-on's own
fields (detail-only fields for `*_details`, the odds fields for
`match_odds`), and SHALL be absent when the switch is off.

#### Scenario: Card-only rows do not bill details
- **WHEN** `apify#fabrikit/portal-inmobiliario-scraper` settles two rows
  with `fetchDetails` on and only one row carries a `description`
- **THEN** the evidence is `{property_result: 2, property_details: 1}`
  plus the flat `actor_start`
