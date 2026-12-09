# apify-connector (delta)

## ADDED Requirements

### Requirement: studio001 commerce and Korea actors are pure endpoint data on the apify provider
Each of the 8 `apify#studio001/*` docs SHALL declare `endpoint` as
`/studio001/<slug>`, `request.path` as `/v2/acts/studio001~<slug>/runs`, an
input binding over the scaffolded mirror, the scaffolded output schema, and a
`usage.model` whose lines cover every event the actor publishes at the
Business-tier (GOLD) rate. No `studio001` doc SHALL declare a lifecycle,
`input.toRequest`, `output.fromResponse`, or `usage.consolidate`.

#### Scenario: Shared chain settles the derived fold
- **WHEN** any `studio001` doc replays the provider's `run-succeeded` chain
  with its `test-inputs.json` body
- **THEN** it settles 200 with usage equal to the model's fold over its
  `CHAIN_COUNTS` (or `{key: 2}` for single-metered docs), `actor_start` at 1
  ($0.00005), and two output rows

### Requirement: Estimates reflect verified actor defaults and input-switched lines
Every `studio001` doc SHALL bind the actor's verified published defaults for
the knobs `usage.estimate` reads and SHALL promise input-switched add-on or
mode-selected lines only when enabled by the input.

#### Scenario: Enrichment toggles switch or add metered lines
- **WHEN** `apify#studio001/shopify-app-store-intel-api` is estimated with
  `targets: ["email marketing", "klaviyo-email-marketing"]`,
  `maxAppsPerTarget: 5`, `includeReviews: true`, and `maxReviewsPerApp: 4`
- **THEN** the evidence is `{app_extracted: 6, review_extracted: 24,
  actor_start: 1}` (5 for the search keyword + 1 for the direct app handle)

#### Scenario: Uncapped trending mode estimates the D24 floor
- **WHEN** `apify#studio001/oliveyoung-global-kr-beauty-api` is estimated with
  `mode: "popular_keywords"`
- **THEN** the evidence is `{product_extracted: 0, actor_start: 1}`

### Requirement: Zero-charge diagnostic rows settle at $0 on metered lines
Each `studio001` doc whose actor emits diagnostic rows with a non-`"ok"`
`status` (`error`, `no_results`, `unavailable`, `blocked`, `invalid_target`)
SHALL exclude those rows from metered item counts in `usage.evidence` while
preserving plain rows without a `status` field for synthetic fixture replay.

#### Scenario: Mixed ok and blocked rows settle only ok rows
- **WHEN** `apify#studio001/shopify-app-store-intel-api` settles a dataset
  with 1 `status: "ok"` app, 1 `status: "blocked"` app, and 1 `status: "ok"`
  review
- **THEN** the settled evidence is `{app_extracted: 1, review_extracted: 1,
  actor_start: 1}`
