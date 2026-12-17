# unlimitedscrapers-connector (delta)

## ADDED Requirements

### Requirement: UnlimitedScrapers provider definition
The unlimitedscrapers provider SHALL declare name `unlimitedscrapers`,
`request.baseUrl` from a single `BASE_URL` constant
(`https://api.unlimitedscrapers.com/v2`, the version whose `data` is
TikTok's own objects), auth
`presets.auth.header("x-api-key")`, a static `Accept: application/json`
request header, timeouts of 30 s per request and 40 s per run, category
`tiktok`, a single `default` credit pool in US dollars, and a
provider-level `output.fromError` that returns only `error.message`,
`error.code` and `error.retryable` (no raw body: one operator key serves
every caller, so 401, 402 and `account_suspended` describe the operator's
own vendor account). No summary, description or note states a price.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly fifteen `unlimitedscrapers#tiktok/...` endpoints exist,
  named as in Monid's hosted catalog through `endpoint` (vendor path in
  brackets): `profile` (`user/profile`), `profile-videos` (`user/posts`),
  `followers` (`user/followers`), `following` (`user/following`), `video`,
  `comments` (`video/comments`), `comment-replies`
  (`video/comment/replies`), `song` (`music`), `song-videos`
  (`music/videos`), `search-keyword` (`search/videos`), `search-users`
  (`search/users`), `search-suggestions` (`search/suggestions`), `hashtags`
  (`hashtag/search`), `hashtag`, `search-hashtag` (`hashtag/videos`)

### Requirement: Flat price per successful call
Every endpoint SHALL settle the provider's flat `PER_CALL` model: $0.0005
of `default` per successful (2xx) call, empty results included. The vendor
meter `credits_used` SHALL NOT be claimed: `consolidate` strips
`credits_used` and `credits_remaining` and claims nothing, so the vendor's
account pricing never moves the settled amount. The estimate SHALL be one
call at $0.0005.

#### Scenario: Happy settle
- **WHEN** `unlimitedscrapers#tiktok/search-keyword` returns 200 with data
- **THEN** usage is `{credits: {default: 0.0005}, evidence: {CALL: 1}}` and
  the output carries neither `credits_used` nor `credits_remaining`

#### Scenario: Empty result is billed
- **WHEN** any endpoint returns 200 with an empty `data`
- **THEN** usage is `{credits: {default: 0.0005}, evidence: {CALL: 1}}`

#### Scenario: The vendor meter never moves the price
- **WHEN** `unlimitedscrapers#tiktok/video` returns 200 with
  `credits_used` 0, 9 or absent
- **THEN** usage is `{credits: {default: 0.0005}, evidence: {CALL: 1}}`

#### Scenario: Errors are free
- **WHEN** the vendor answers 400, 401, 402 (`insufficient_credits`,
  final, not retryable), 403 (`account_suspended`, `followers_hidden`,
  `following_hidden`, `endpoint_disabled`), 404 (`not_found`, `gone`) or
  503 (`upstream_failed`, `timeout`, retryable)
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}` and output `{message, code, retryable}`

### Requirement: Faithful input mirrors
Each endpoint's query schema SHALL mirror the parameters
the vendor's OpenAPI spec (https://api.unlimitedscrapers.com/openapi.json)
documents for it, including `raw` and `fields` (`full` | `clean`) on every
endpoint, with vendor
bounds as JSON Schema constraints (numeric-id patterns, `count` ranges per
endpoint, `query` max 200 characters, the `sort_by` / `date_posted`
enums), and SHALL be strict. Either-or inputs (username / user_id,
video_id / url, hashtag / ch_id) SHALL be optional fields documented in
`notes`, since cross-field refinements do not compile.

#### Scenario: Unknown key rejected
- **WHEN** a caller passes an undocumented query key
- **THEN** the run fails with INVALID_INPUT before any network call

### Requirement: Loose output documentation
Each endpoint SHALL declare an `output.schema` describing the v2 envelope
(`ok`, `data`, `cursor`, `has_more`, `request_id`, `endpoint`, `target`,
`meta`) and its TikTok objects (post, user, comment, sound, hashtag,
profile, suggestion) with every field optional, every object loose, and
each level also accepting any record, so `fields=clean`, `raw=true` or
vendor drift can never fail a paid run.

#### Scenario: fields is a closed enum
- **WHEN** a caller passes `fields=small`
- **THEN** the run fails with INVALID_INPUT before any network call
