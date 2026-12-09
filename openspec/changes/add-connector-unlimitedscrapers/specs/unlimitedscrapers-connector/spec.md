# unlimitedscrapers-connector (delta)

## ADDED Requirements

### Requirement: UnlimitedScrapers provider definition
The unlimitedscrapers provider SHALL declare name `unlimitedscrapers`,
`request.baseUrl` from a single `BASE_URL` constant (the Monid
deployment's origin, same paths as `https://api.unlimitedscrapers.com/v1`),
auth
`presets.auth.header("x-api-key")`, category `tiktok`, a single `default`
credit pool labelled "UnlimitedScrapers credits", and a provider-level
`output.fromError` that reads `error.message`, `error.code` and
`error.retryable` and keeps the raw body under `raw`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly sixteen `unlimitedscrapers#tiktok/...` endpoints exist:
  `user/posts`, `user/profile`, `user/followers`, `user/following`,
  `video`, `video/comments`, `video/comment/replies`, `feed`, `music`,
  `music/videos`, `search/videos`, `search/users`, `search/suggestions`,
  `hashtag/search`, `hashtag`, `hashtag/videos`

### Requirement: Per-endpoint billing from the vendor's meter
Every endpoint SHALL be leaf PER_UNIT (`RESULT`) at its card in `default`
credits ($0.0001 each): 9 for `music`, `search/videos`,
`search/suggestions`, `hashtag/search`, `hashtag`; 7 for `feed`; 5 for
`user/followers`, `user/following`, `video`, `video/comment/replies`,
`music/videos`, `hashtag/videos`; 4 for `user/posts`, `video/comments`,
`search/users`; 2 for `user/profile`. The vendor meter `credits_used` SHALL be
authoritative including 0: `consolidate` claims it as-is and strips
`credits_used` and `credits_remaining`; `evidence` counts 1 when the meter
is positive, 0 when it is 0, and 1 when it is absent. The estimate SHALL
be one call at the card.

#### Scenario: Happy settle
- **WHEN** `unlimitedscrapers#tiktok/search/videos` returns 200 with
  `credits_used: 9`
- **THEN** usage is `{credits: {default: 9}, evidence: {RESULT: 1}}` and
  the output carries neither `credits_used` nor `credits_remaining`

#### Scenario: Empty result settles 0
- **WHEN** any endpoint returns 200 with an empty `data` and
  `credits_used: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Missing meter settles the card
- **WHEN** `unlimitedscrapers#tiktok/feed` returns 200 without
  `credits_used`
- **THEN** usage is `{credits: {default: 7}, evidence: {RESULT: 1}}`

#### Scenario: Errors are free
- **WHEN** the vendor answers 400, 401, 402, 403, 404, 429 or 503
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}` and output `{message, code, retryable, raw}`

### Requirement: Faithful input mirrors
Each endpoint's query schema SHALL mirror the parameters
https://unlimitedscrapers.com/llms.txt documents for it, with vendor
bounds as JSON Schema constraints (numeric-id patterns, `count` ranges per
endpoint, `query` max 200 characters, the `sort_by` / `date_posted`
enums), and SHALL be strict. Either-or inputs (username / user_id,
video_id / url, hashtag / ch_id) SHALL be optional fields documented in
`notes`, since cross-field refinements do not compile.

#### Scenario: Unknown key rejected
- **WHEN** a caller passes an undocumented query key
- **THEN** the run fails with INVALID_INPUT before any network call
