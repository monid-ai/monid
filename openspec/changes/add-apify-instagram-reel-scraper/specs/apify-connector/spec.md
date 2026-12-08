# apify-connector (delta)

## ADDED Requirements

### Requirement: The reel scraper is pure endpoint data on the apify provider
`apify#apify/instagram-reel-scraper` SHALL declare `endpoint` as
`/apify/instagram-reel-scraper`, `request.path` as
`/v2/acts/apify~instagram-reel-scraper/runs`, an input binding over the
scaffolded mirror, the scaffolded output schema, and a `usage.model` whose
lines are every event the actor publishes except `video-download`, pinned at
the Business-tier rate. It SHALL NOT declare a lifecycle,
`input.toRequest`, `output.fromResponse` or `usage.consolidate`.

#### Scenario: Shared chain settles the derived fold
- **WHEN** the doc replays the provider's `run-succeeded` chain with its
  `test-inputs.json` body
- **THEN** it settles 200 with usage `{reel: 2}` plus the flat
  `actor_start` at 1, and two output rows

### Requirement: Add-on lines follow their inputs
The estimate SHALL be `resultsLimit` × the `username` count reels, with
`shares_count` promised at the same count when `includeSharesCount` is on
and `transcript` promised at the D24 floor 0 when `includeTranscript` is on
(reel durations are unknowable pre-run). At settle, `shares_count` SHALL
count the items carrying a numeric `sharesCount`, and `transcript` SHALL sum
`ceil(videoDuration / 60)` over the items carrying a `transcript`.

#### Scenario: Both add-ons on
- **WHEN** the doc is estimated with two usernames, `resultsLimit: 3`,
  `includeSharesCount: true` and `includeTranscript: true`
- **THEN** the evidence is `{reel: 6, shares_count: 6, transcript: 0,
  actor_start: 1}`

### Requirement: The video download is rejected, not billed blind
The binding SHALL accept only `includeDownloadedVideo: false`, and the drift
suite SHALL list `video-download` for this doc in its EXCLUDED map with the
reason: the event bills per started megabyte and the dataset publishes no
file size.

#### Scenario: A download request never reaches the wire
- **WHEN** the doc runs with `includeDownloadedVideo: true`
- **THEN** the run fails INVALID_INPUT before any wire call
