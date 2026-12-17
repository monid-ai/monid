# unlimitedscrapers-connector (delta)

## ADDED Requirements

### Requirement: UnlimitedScrapers provider definition
The unlimitedscrapers provider SHALL declare name `unlimitedscrapers`,
`request.baseUrl` from one `BASE_URL` constant
(`https://api.unlimitedscrapers.com/v2`), auth
`presets.auth.header("x-api-key")`, an `Accept: application/json` header,
timeouts of 30 s per request and 40 s per run, category `tiktok`, one
`default` pool in US dollars and a provider-level `output.fromError`. No
summary, description or note states a price.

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

### Requirement: Error digest
`output.fromError` SHALL be a closed term and SHALL return no raw body.
A caller-facing code SHALL keep the vendor's `message`, `code` and
`retryable`, with vendor paths in the message rewritten to endpoint
names. Every other code, undocumented ones included, describes the
operator's own vendor account (one key serves every caller) and SHALL
return the neutral body Monid's hosted adaptor answers. The HTTP status
stays the vendor's: `fromError` cannot change it.

#### Scenario: Caller-facing errors keep the vendor's words
- **WHEN** the vendor answers 400 `bad_request`, 403 `followers_hidden` /
  `following_hidden`, 404 `not_found` / `gone` or 503 `upstream_failed` /
  `timeout`
- **THEN** the output is `{message, code, retryable}` as the vendor sent
  them

#### Scenario: Operator-account errors are neutral
- **WHEN** the vendor answers 401 `invalid_api_key`, 402
  `insufficient_credits` ("out of credits; buy credits at …"), 403
  `account_suspended` / `endpoint_disabled` / `forbidden`, or any code the
  spec does not document
- **THEN** the output is exactly `{code: "provider_unavailable", message:
  "Service temporarily unavailable. Retry later."}` and the HTTP status is
  the vendor's

#### Scenario: Vendor paths become endpoint names
- **WHEN** the vendor answers 404 `not_found` with "no TikTok hashtag named
  exactly \"x\"; find the right one with
  /v1/tiktok/hashtag/search?query=x and pass its id as ch_id"
- **THEN** the output message reads "… find the right one with
  /tiktok/hashtags?query=x and pass its id as ch_id"; a versioned path
  that names no endpoint only loses its `/v<N>` prefix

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
  `{credits: {}, evidence: {}}`

### Requirement: Faithful input mirrors
Each endpoint's query schema SHALL mirror the parameters of the vendor's
OpenAPI spec (version 2026-12-14), with its bounds as JSON Schema
constraints, and SHALL be strict, except `search_id`, which the opaque
cursor already carries. Either-or inputs SHALL be optional fields
documented in `notes` (cross-field refinements do not compile). Every
input a description or note offers SHALL be accepted by the schema.

#### Scenario: Unknown key rejected
- **WHEN** a caller passes an undocumented query key
- **THEN** the run fails with INVALID_INPUT before any network call

#### Scenario: A sound URL is accepted
- **WHEN** a caller passes `music_id:
  "https://www.tiktok.com/music/original-sound-7200000000000000001"` to
  `unlimitedscrapers#tiktok/song` or `unlimitedscrapers#tiktok/song-videos`
- **THEN** the input passes; `music_id: "abc"` fails with INVALID_INPUT

#### Scenario: Search page size
- **WHEN** a caller passes `count: 50` to
  `unlimitedscrapers#tiktok/search-keyword`
- **THEN** the input passes; `count: 51` fails with INVALID_INPUT

#### Scenario: sec_user_id on every user endpoint
- **WHEN** a caller passes `user_id` and `sec_user_id` to
  `unlimitedscrapers#tiktok/profile`, `profile-videos`, `followers` or
  `following`
- **THEN** the input passes

### Requirement: Query length
Every `query` SHALL be capped at 200 characters, and its description
SHALL state the vendor's cap of 200 UTF-8 bytes. The compiled JSON Schema
counts characters and `.refine` does not survive compilation, so the byte
cap cannot be enforced before the call.

#### Scenario: Over 200 characters
- **WHEN** a caller passes a 201-character `query`
- **THEN** the run fails with INVALID_INPUT before any network call

#### Scenario: Within 200 characters but over 200 bytes
- **WHEN** a caller passes 100 Chinese characters (300 UTF-8 bytes)
- **THEN** the input passes the schema and the vendor's 400
  `bad_request` is free provider-error data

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
