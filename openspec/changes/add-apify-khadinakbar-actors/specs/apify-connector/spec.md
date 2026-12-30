# apify-connector (delta)

## ADDED Requirements

### Requirement: khadinakbar actors are pure endpoint data on the apify provider
Each of the 25 `apify#khadinakbar/*` docs SHALL declare `endpoint` as
`/khadinakbar/<slug>`, `request.path` as `/v2/acts/khadinakbar~<slug>/runs`,
an input binding over the published input schema with every cost knob
bounded, and a `usage.model` whose lines are every event the actor
publishes, pinned at the GOLD-tier rate. No khadinakbar doc SHALL declare a
lifecycle, `input.toRequest`, `output.fromResponse` or `usage.consolidate`.

#### Scenario: Shared chain settles the derived fold
- **WHEN** any khadinakbar doc replays the provider's `run-succeeded` chain
  with its `test-inputs.json` body
- **THEN** it settles 200 with usage equal to the model's fold over its
  `CHAIN_COUNTS` (or `{key: 2}` for single-metered docs), every flat line
  at 1, and two output rows

### Requirement: Paid add-ons are off unless requested
Input-gated lines SHALL count in the estimate and the evidence only when
their input switch is on.

#### Scenario: Change tracking stays off by default
- **WHEN** `apify#khadinakbar/amazon-bestsellers-scraper` runs without
  `trackChanges`
- **THEN** the bound body carries `trackChanges: false`

#### Scenario: A switched-on add-on is billed per row
- **WHEN** `apify#khadinakbar/cargurus-scraper` is estimated with two postal
  codes, `maxResults: 5` and `includeDetails: true`
- **THEN** the evidence is
  `{listing_scraped: 5, details_added: 5, actor_start: 1}`
