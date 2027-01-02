# scrapely-connector (delta)

## ADDED Requirements

### Requirement: Scrapely provider definition with two credit pools
The scrapely provider SHALL declare name `scrapely`, `request.baseUrl`
`https://app.scrapely.co/api/v1`, auth `presets.auth.header("X-API-Key")`,
timeouts 65 s request / 70 s run, and one credit pool: `default` ("US
dollars", the prepaid data balance). Its `usage.consolidate` SHALL pluck a top-level `charged_usd` as the
`default` claim (omitted when absent) and strip `balance_usd` from the output.
Its `output.fromError` SHALL normalize `{error, message?}` into
`{message, error?, raw}` with `balance_usd` removed from `raw` and the
balance amount removed from both copies of the message text.

#### Scenario: Claim wins and is plucked
- **WHEN** `POST /people/search` returns three rows with `charged_usd` 0.003
  and `balance_usd`
- **THEN** usage is `{credits: {default: 0.003}, evidence: {RESULT: 3}}` and
  neither `charged_usd` nor `balance_usd` is in the output

#### Scenario: Vendor non-2xx is zero-billed data
- **WHEN** any endpoint receives a 401 `{error, message}` or a 402
  `insufficient_balance`
- **THEN** `isProviderError` is true, usage is `{credits: {}, evidence: {}}`,
  and no `balance_usd` appears in the output

### Requirement: Post search bills per post with a page-ceiling estimate
`scrapely#search/posts` SHALL be `POST /search/posts` with `query` required
and `type` in `top|latest`, priced PER_UNIT RESULT at $0.00015 against
`default`. The estimate SHALL be 20 results (one page; the request has no
limiting knob) and the evidence SHALL count `$.posts`.

#### Scenario: Empty search is free
- **WHEN** the search returns `posts: []` with `charged_usd: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: People search requires a cap only on billed searches
`scrapely#people/search` SHALL bind its body as a union of a
`count_only: true` branch and a branch with `limit` required, priced PER_UNIT
RESULT at $0.001. The estimate SHALL be 0 for a count and `limit` otherwise.

#### Scenario: A free count needs no limit
- **WHEN** the body is `{count_only: true, ...filters}`
- **THEN** the input is accepted, the estimate is 0 and the settle is free

#### Scenario: A billed search without a limit is refused
- **WHEN** the body has filters but neither `count_only: true` nor `limit`
- **THEN** the run fails INVALID_INPUT before any wire call

### Requirement: Website finder bills per domain found
`scrapely#enrich/website` SHALL be `POST /enrich/website` with 1-10
`handles`, priced PER_UNIT RESULT at $0.01, estimating one result per distinct
handle and counting results whose `domain` is a non-empty string.

#### Scenario: A miss is free
- **WHEN** one of two handles resolves and the other returns
  `error: handle_not_found`
- **THEN** usage is `{credits: {default: 0.01}, evidence: {RESULT: 1}}` and
  the per-result `charged_usd` survives in the output

### Requirement: Email finder bills the data balance per verified email
`scrapely#enrich/email` SHALL be `POST /enrich/email` with `handle` required,
priced PER_UNIT RESULT at $0.05 against `default`, counting 1 only when
`email` is non-empty, `emailValidity` is `valid` or `catchall`, and the
response does not report `charged_usd: 0`. Its top-level `charged_usd` SHALL
be the vendor claim (provider consolidate).

#### Scenario: A paid email settles on the claim
- **WHEN** the response carries a valid email and `charged_usd` 0.05
- **THEN** usage is `{credits: {default: 0.05}, evidence: {RESULT: 1}}` and
  `charged_usd` is absent from the output

#### Scenario: A repeat of an already-paid handle is free
- **WHEN** the response carries a valid email and `charged_usd: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Unverified email is free
- **WHEN** the response carries `emailValidity: "unverified"`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: Follower lists run as a job with a required cap
`scrapely#lists` SHALL be `POST /lists` with `handle` and `max_users`
required and `type` in `followers|following|verified_followers`, priced
PER_UNIT RESULT at $0.00001 per user. It SHALL carry `lifecycle.start`,
`lifecycle.poll` and a `lifecycle.stop` that cancels nothing (no vendor cancel
route): it SHALL settle a job already `completed` or `stopped`, or `failed`
after scraping users, and return UNRESOLVED (with the job id) for a job still
pending or running or whose status cannot be read. The poll SHALL wait on
`GET /lists/{id}` until a terminal status, then return the first page of
`GET /lists/{id}/users` (the status body when that read fails). A non-2xx
status read SHALL keep the run RUNNING, never settle zero. Evidence SHALL read `$.list.users_count` and the
endpoint consolidate SHALL read `$.list.charged_usd`.

#### Scenario: Job completes and settles on the job meter
- **WHEN** the job reaches `completed` with `users_count` 3 and
  `charged_usd` 0.00003
- **THEN** usage is `{credits: {default: 0.00003}, evidence: {RESULT: 3}}` and
  the output carries `list.id`, `users` and `next_after_id`

#### Scenario: A job that failed before charging is free
- **WHEN** the job reaches `failed` with `users_count` 0
- **THEN** the run settles as a synthesized 500 with zero usage and the
  vendor's `error` as the message

#### Scenario: Stop on a running job is unresolved
- **WHEN** the run is stopped while the job is still `pending`
- **THEN** the stop outcome is UNRESOLVED (the job keeps charging upstream)

#### Scenario: An unreadable status never settles zero
- **WHEN** the status read answers non-2xx (a revoked key's 401 included)
- **THEN** the poll stays RUNNING, and a stop whose read fails or throws is
  UNRESOLVED

#### Scenario: A stopped job keeps its bill
- **WHEN** the job reaches `stopped` after scraping users
- **THEN** the run settles as a 200 with those users billed

### Requirement: Job readers are free
`scrapely#lists/{list_id}` and `scrapely#lists/{list_id}/users` SHALL be the
vendor's GET readers with model FREE; neither SHALL bill the nested
`list.charged_usd`.

#### Scenario: Reading a charged job bills nothing
- **WHEN** `GET /lists/{list_id}` returns a job with `charged_usd` 0.00003
- **THEN** usage is `{credits: {}, evidence: {}}`
