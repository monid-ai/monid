# scrappa-connector (delta)

Builds on `add-connector-scrappa`. The provider requirements of that
change are unchanged and apply to every endpoint below.

## ADDED Requirements

### Requirement: Social media and web endpoints

The scrappa connector SHALL add 42 endpoints for social media and web
scraping, each with the identity of its vendor path and no explicit
`endpoint`.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 80 `scrappa#...` docs exist: the 38 of part 1 and the
  42 listed in the proposal
- **AND** every new doc inherits the provider's auth, timeouts, lifecycle
  `start` and `usage.consolidate`

#### Scenario: The ids are locked

- **WHEN** the compiled bundle is compared with `connectors/ids.lock.json`
- **THEN** each of the 42 new ids is present in the lock and none is
  reported new, removed or renamed

#### Scenario: No Google web search

- **WHEN** the catalog is read
- **THEN** no scrappa id is `search`, `search-ai-overview`, `linkedin/search`
  or `linkedin/posts/search`, and no description presents a Google web
  search as a feature

### Requirement: Inputs mirror the vendor OpenAPI

Every new input object an endpoint declares SHALL be `.strict()` and SHALL
mirror the vendor's published parameters as read on 2026-12-09, with the
bounds, enums, patterns and date formats the vendor states and with
optionality only. An array parameter SHALL keep the vendor key with the `[]`
suffix. Rules between parameters are stated in `meta.notes` and enforced by
the vendor's 4xx.

#### Scenario: An unknown field

- **WHEN** an input carries a key the declared parameter object does not
  contain, or omits a required key
- **THEN** the run fails with INVALID_INPUT before any request leaves

#### Scenario: An undeclared parameter group

- **WHEN** an input fills a parameter group the endpoint declares no schema
  for
- **THEN** that group is not validated, because no schema is declared for
  it, and its keys may still reach the request; callers send only declared
  groups

### Requirement: Crawl states its own card

`scrappa#web-scraper/crawl` SHALL be a `POST` with a JSON body and
`PER_UNIT·PAGE`, one credit per page fetched over HTTP and three per page
that needed a browser. The endpoint binds `limit` to the vendor's default of
10 when the caller omits it, so the estimate reads the validated value, and
the evidence is the stated charge. Without the header it is the number of
returned pages at one credit each (`limit` when the body has no page list).

#### Scenario: Pages fetched

- **GIVEN** a crawl input with `limit: 2`
- **WHEN** the vendor answers 200 with `X-Credits-Charged: 2`
- **THEN** usage is `{credits: {default: 2}, evidence: {PAGE: 2}}`

#### Scenario: A browser page

- **WHEN** the vendor answers 200 with `X-Credits-Charged: 4` for two pages
  (one needed a browser)
- **THEN** usage is `{credits: {default: 4}, evidence: {PAGE: 4}}`

### Requirement: Markdown is relayed as text

`scrappa#web-scraper` with `response_type=markdown` SHALL return the
vendor's `text/markdown` body as the engine decodes it: a string, except
that a body which is itself valid JSON (for example `123`) arrives as that
JSON value and an empty body arrives as `null` (`engine/transport.ts`
`sniffDecode`, the universal body rule). Replay fixtures JSON-encode string
bodies, so the recorded test cannot show this difference.

#### Scenario: A markdown page

- **WHEN** the vendor answers 200 with a markdown body that is not valid JSON
- **THEN** `output` equals that body and usage is
  `{credits: {default: 1}, evidence: {RESULT: 1}}`

### Requirement: Fixtures carry no third-party identities

Every recorded fixture of the new endpoints SHALL target a public brand or
public figure, and SHALL replace the handle, name, id, avatar and bio of any
other account with a placeholder.

#### Scenario: Comments and replies

- **WHEN** a fixture holds comments, replies, search hits or reposts by
  other accounts
- **THEN** their authors read `user-N`, `User N` or `redditor-N`, and no
  e-mail address or phone number is present

### Requirement: Every endpoint is tested against a recorded fixture

Every new endpoint SHALL carry an `endpoint.test.ts` that replays a
recorded `happy` fixture, asserts the usage, the untouched body and a
non-empty main result, replays the recorded 401 as a provider error, asserts
a schema gate with its near-twin, and runs a live test gated on
`SCRAPPA_CREDENTIALS_API_KEY` that asserts the usage shape.

A cursor a response returns SHALL pass the same endpoint's input validation
unchanged; `provider.test.ts` checks this for every recorded cursor that has
a matching input. Two exceptions: `x-twitter/tweet/conversation` returns a
cursor of about 400 characters that passes the mirror, but the vendor
currently refuses input cursors over 200 characters; and `youtube/comments`
returns a continuation token but declares no continuation input, so only the
first page is reachable and the test does not check that token.

#### Scenario: Replay

- **WHEN** `deno task test` runs with no network
- **THEN** all 80 endpoint replay tests and the provider suite pass

#### Scenario: Live

- **GIVEN** `SCRAPPA_CREDENTIALS_API_KEY` is set
- **WHEN** `deno task test:live connectors/scrappa/` runs
- **THEN** every endpoint answers a non-error result of the expected shape
