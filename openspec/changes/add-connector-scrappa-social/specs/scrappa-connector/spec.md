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

Every new input object SHALL be `.strict()` and SHALL mirror the vendor's
published parameters as read on 2026-12-09, with optionality only. An array
parameter SHALL keep the vendor key with the `[]` suffix.

#### Scenario: An unknown field

- **WHEN** an input carries a key the mirror does not declare, or omits a
  required key
- **THEN** the run fails with INVALID_INPUT before any request leaves

### Requirement: Crawl states its own card

`scrappa#web-scraper/crawl` SHALL be a `POST` with a JSON body and
`PER_UNIT·PAGE`, one credit per page, with an estimate of `limit`
(default 10) and an evidence of the stated charge (`limit` without the
header).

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
vendor's `text/markdown` body unchanged as a string.

#### Scenario: A markdown page

- **WHEN** the vendor answers 200 with a markdown body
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
non-empty main result, plus a live test gated on
`SCRAPPA_CREDENTIALS_API_KEY`.

#### Scenario: Replay

- **WHEN** `deno task test` runs with no network
- **THEN** all 80 endpoint replay tests and the provider suite pass

#### Scenario: Live

- **GIVEN** `SCRAPPA_CREDENTIALS_API_KEY` is set
- **WHEN** `deno task test:live connectors/scrappa/` runs
- **THEN** every endpoint answers a non-error result of the expected shape
