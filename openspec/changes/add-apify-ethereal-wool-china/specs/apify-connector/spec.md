# apify-connector (delta)

## ADDED Requirements

### Requirement: ethereal_wool actors are pure endpoint data on the apify provider

Each of the 5 `apify#ethereal_wool/*` docs SHALL declare:

- `endpoint` as `/ethereal_wool/<slug>`;
- `request.path` as `/v2/acts/ethereal_wool~<slug>/runs`;
- an input binding over the scaffolded mirror;
- a `usage.model` whose lines are every event the actor publishes, pinned
  at the Business-tier rate.
- a `usage.evidence` fn that skips the uncharged `PAID_PLAN_REQUIRED`
  notice row a free-plan refusal stores.

No ethereal_wool doc SHALL declare a lifecycle, `input.toRequest`,
`output.fromResponse` or `usage.consolidate`.

#### Scenario: Shared chain settles the derived fold

- **WHEN** any ethereal_wool doc replays the provider's `run-succeeded`
  chain with its `test-inputs.json` body
- **THEN** it settles 200 with usage equal to the model's fold over its
  `CHAIN_COUNTS` row (or `{key: 2}` for single-metered docs), with two
  output rows

### Requirement: Multi-mode actors are offered in their proven mode only

The bindings of `wechat-channels-scraper`, `bilibili-scraper` and
`weibo-scraper` SHALL pin the actor's mode switch to the one mode they
offer. They SHALL omit the other modes' own inputs and SHALL be strict,
so a request carrying an omitted input fails before any wire call.

#### Scenario: Another mode is rejected before the wire

- **WHEN** `apify#ethereal_wool/wechat-channels-scraper` runs with
  `operation: "videoComments"`
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: An omitted mode's input is rejected, not forwarded

- **WHEN** `apify#ethereal_wool/weibo-scraper` runs with `profileUrls`
- **THEN** the run fails INVALID_INPUT before any wire call

### Requirement: Estimates are deduced from the binding

The search docs SHALL estimate their row cap. For bilibili-scraper and
weibo-scraper, `maxItems` is required at the binding. For WeChat it
defaults to the actor's verified published 50. The transcript docs SHALL
estimate one started minute per URL, and SHALL settle
`max(1, ceil(durationSec / 60))` per stored row.

#### Scenario: WeChat detail lookups bill on top of their rows

- **WHEN** `apify#ethereal_wool/wechat-channels-scraper` is estimated
  with `searchKeywords: []`, two `videoIds` and `maxItems: 5`
- **THEN** the evidence is `{result: 5, video_detail: 2}`

#### Scenario: Transcript floor per URL

- **WHEN** `apify#ethereal_wool/douyin-transcript-scraper` is estimated
  with three `videoUrls`
- **THEN** the evidence is `{MINUTE: 3}` and the credits are 0.075

#### Scenario: The paid-plan notice row bills nothing

- **WHEN** any ethereal_wool doc settles a run whose dataset holds only
  the `{error: "PAID_PLAN_REQUIRED"}` notice row
- **THEN** every metered count is 0 and the credits are 0
