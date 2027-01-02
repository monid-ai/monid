# apify-connector (delta)

## ADDED Requirements

### Requirement: Shopee actors are pure endpoint data on the apify provider

Each `apify#<owner>/shopee-*` doc SHALL declare `endpoint` as
`/<owner>/<slug>`, `request.path` as `/v2/acts/<owner>~<slug>/runs` with the
actor's real Store slug, an input binding over the scaffolded mirror, a
`usage.model` whose lines are every event the actor publishes pinned at the
Business-tier rate, and `timeouts.runMs` equal to the actor's own published
default run timeout. No Shopee doc SHALL declare a lifecycle,
`input.toRequest`, `output.fromResponse`, or `usage.consolidate`.

#### Scenario: Shared chain settles the derived fold

- **WHEN** any Shopee doc replays the provider's `run-succeeded` chain with its
  `test-inputs.json` body
- **THEN** it settles 200 with usage equal to the model's fold over its
  `CHAIN_COUNTS` (or `{key: 2}` for single-metered docs), every flat line at
  1, and two output rows

#### Scenario: A published per-GB start event is pinned at its published rate

- **WHEN** `apify#xtracto/shopee-scraper` (4 GB default memory, $0.05 per-GB
  start) is checked by the drift suite
- **THEN** its `actor_start` line pinned at `0.05` passes, and the endpoint's
  notes state that the settled charge is about $0.20

### Requirement: A hard product cap is the estimate

Every Shopee doc whose only bound is a product cap SHALL require that cap at
the binding, so the pre-run hold is deducible, and SHALL settle on the
delivered rows.

#### Scenario: The cap is required before the wire

- **WHEN** `apify#gio21/shopee-scraper` runs without `maxItems`
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: The estimate is the cap

- **WHEN** `apify#gio21/shopee-scraper` is estimated with `maxItems: 50`
- **THEN** the evidence is `{default_dataset_item: 50, actor_start: 1}`

### Requirement: Input-gated lines appear only when switched on, and settle on
observable counts

A line the actor bills only under an input switch SHALL be absent from the
evidence vector when the switch is off, and when it is on SHALL settle on a
count the run makes observable — never on a constant. Where the actor writes
that line to a dataset this connector does not read, the doc SHALL evidence
the actor's own per-row counter and SHALL say so in its notes.

#### Scenario: The review add-on is off

- **WHEN** `apify#zen-studio/shopee-product-detail-scraper` runs without
  `includeReviews`
- **THEN** its evidence carries `result` and `default_dataset_item` only

#### Scenario: The review add-on is on

- **WHEN** the same doc runs with `includeReviews: true` and the settled
  product rows carry no `reviewsFetched`
- **THEN** `reviews` settles at 0 and the products still bill their own lines

### Requirement: `_warning` rows bill the platform line only

Docs whose actor pushes `_warning` rows SHALL count them toward
`default_dataset_item` and SHALL exclude them from the actor's own per-product
or per-review line.

#### Scenario: A failed product

- **WHEN** a settled row carries `_warning`
- **THEN** it adds 1 to `default_dataset_item` and 0 to `result`
