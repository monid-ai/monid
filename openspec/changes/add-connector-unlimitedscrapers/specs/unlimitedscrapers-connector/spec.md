# unlimitedscrapers-connector (delta)

## ADDED Requirements

### Requirement: UnlimitedScrapers provider definition
The unlimitedscrapers provider SHALL declare name `unlimitedscrapers`,
`request.baseUrl` `https://api.unlimitedscrapers.com/v1`, auth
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

### Requirement: Flat per-call billing with the vendor's meter
Every endpoint SHALL be leaf PER_CALL consuming 1 `default` credit
($0.0005, the vendor's public card). The provider `consolidate` SHALL claim
`credits_used` when it is a positive number and SHALL strip
`credits_used` and `credits_remaining` from the payload. An empty page
(`data: []`) is a successful call and SHALL bill like any other.

#### Scenario: Happy settle
- **WHEN** any endpoint returns 200 with `credits_used: 1`
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}` and the
  output carries neither `credits_used` nor `credits_remaining`

#### Scenario: Unlimited-plan key
- **WHEN** a run returns 200 with `credits_used: 0` (or no meter)
- **THEN** the zero claim prunes and the derived fold settles
  `{credits: {default: 1}, evidence: {CALL: 1}}`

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
