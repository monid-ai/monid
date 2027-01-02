# namingfox-connector (delta)

## ADDED Requirements

### Requirement: One run returns the finished search
`namingfox#searches` SHALL submit `POST /searches` with
`Idempotency-Key: {runId}:submit` and read `GET /searches/{id}` until
`status` is `done` or `failed`. A read answering 408, 429 or 5xx SHALL
keep the run open.

#### Scenario: Finished search
- **WHEN** the search reaches `done`
- **THEN** the run completes with 200 and the search as output, without
  its `credits` receipt

#### Scenario: Failed search
- **WHEN** the search reaches `failed`
- **THEN** the run completes as a 502 provider error with code
  `search_failed` and `{credits: {}, evidence: {}}`

### Requirement: NamingFox's receipt settles the run
Usage SHALL be `credits.used` of the finished search, in the `default`
pool of NamingFox credits.

#### Scenario: A name under the asked level
- **WHEN** 2 names are asked for at `min_score` 8.0 and one delivered
  name costs 1 credit
- **THEN** usage is `{credits: {default: 4}, evidence: {CREDIT: 4}}`

#### Scenario: No names found
- **WHEN** the search is `done` with no names
- **THEN** usage is `{credits: {}, evidence: {CREDIT: 0}}`

### Requirement: Estimate is the hold
The estimate SHALL be `rules.target` (default 10) times the price of the
level of `rules.min_score` (default 7.0): 1, 2, 3, 5 or 10 credits at
7.0, 7.5, 8.0, 8.5 and 9.0.

#### Scenario: Three names at 9.0
- **WHEN** `rules` is `{min_score: 9, target: 3}`
- **THEN** the estimate is 30 credits
