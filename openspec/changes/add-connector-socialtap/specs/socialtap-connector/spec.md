# socialtap-connector (delta)

## ADDED Requirements

### Requirement: SocialTap provider definition

The socialtap provider SHALL declare name `socialtap`, `request.baseUrl`
`https://socialtap.dev`, auth `presets.auth.header("x-api-key")`, timeouts
60 s request / 60 s run, credit pool `default` ("SocialTap credits"), and a
provider-level `usage.consolidate`. It SHALL NOT declare a lifecycle, an
`input.toRequest`, an `output.fromResponse`, an `output.fromError`, a
provider-level `usage.estimate` or `usage.evidence`, or any static request
header.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 35 `socialtap#...` docs exist, each a GET whose
  `request.url` is `https://socialtap.dev/` followed by its id's path, with
  the same `auth.inject` fn key and the same `usage.consolidate` fn key
- **AND** no doc carries `input.toRequest`, `output.fromResponse`,
  `output.fromError`, a lifecycle, or `request.headers`

#### Scenario: Transcripts allow for speech-to-text

- **WHEN** the bundle compiles
- **THEN** the three transcript docs carry `timeouts` 300000 / 300000 and
  every other doc 60000 / 60000

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 400, 404 or 429 from the vendor
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is the vendor's error
  envelope unchanged, `error.charged` false

### Requirement: Identities are the vendor's paths

Every endpoint's identity SHALL derive from `request.path`, with no explicit
`endpoint`, and the 35 ids SHALL be recorded in `connectors/ids.lock.json`.

#### Scenario: The ids

- **WHEN** the bundle compiles
- **THEN** the socialtap ids are exactly `socialtap#v1/<platform>/<name>`
  for tiktok profile, posts, post, comments, transcript, search_posts;
  instagram profile, posts, post, comments, transcript; youtube profile,
  posts, post, comments, transcript, search_posts; x profile, posts, post,
  search_posts; linkedin post, search_ads; reddit subreddit_posts, post,
  comments, search_posts; facebook profile, posts, post, search_ads; threads
  profile, posts; googlemaps place, place_reviews
- **AND** each is present in the lock and none is reported new, removed or
  renamed by `deno task ids:check`

### Requirement: Every endpoint is PER_CALL at its base price

Every endpoint SHALL declare `PER_CALL` consuming 1 credit of `default`
(1 credit per call, or per page on a list), with the compiler-synthesized
empty estimate and evidence.

#### Scenario: The estimate is the base price

- **WHEN** any endpoint is estimated with a valid input
- **THEN** the estimate is `{credits: {default: 1}, evidence: {CALL: 1}}`

### Requirement: The vendor's meter settles every success

The provider's `usage.consolidate` SHALL read `meta.credits_charged` from
every 2xx body as the claim on `default`, and SHALL remove
`meta.credits_charged` and `meta.credits_remaining` from the output, leaving
every other field of the envelope as the vendor sent it.

#### Scenario: A read at the base price

- **WHEN** `socialtap#v1/tiktok/profile` answers 200 with
  `meta.credits_charged` 1
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}` with no
  mismatch
- **AND** the output is the vendor's body without `meta.credits_charged` and
  `meta.credits_remaining`

#### Scenario: Speech-to-text costs more and the meter wins

- **WHEN** `socialtap#v1/instagram/transcript` answers 200 with
  `meta.source` `asr` and `meta.credits_charged` 4
- **THEN** usage is `{credits: {default: 4}, evidence: {CALL: 1}}` with
  `mismatch.derived` `{default: 1}`

#### Scenario: A cached answer settles at the base price

- **WHEN** `socialtap#v1/youtube/profile` runs with `max_age` and answers
  200 with `meta.is_cached` true and `meta.credits_charged` 0
- **THEN** the zero claim is pruned and usage is
  `{credits: {default: 1}, evidence: {CALL: 1}}`
- **AND** the two meter fields still leave the output

#### Scenario: An empty page is a charged page

- **WHEN** a list answers 200 with `data: []` and `page.has_more` true
- **THEN** usage is the base price and `page` reaches the caller unchanged

### Requirement: Inputs are strict mirrors of the published OpenAPI

Every endpoint SHALL take only `queryParams`, a `.strict()` object that
mirrors the operation's query parameters in the vendor's OpenAPI (read
2026-12-08): the same names, types, enums, `maxLength` and integer bounds,
a description on every field, no `default` keyword. Every endpoint SHALL
take `max_age`, `max_credits` and `fields`; exactly the list endpoints SHALL
take `limit` (at most the list's page size), `cursor` and `where`. No
endpoint SHALL take `analysis`, `about`, `brand`, `labels` or `criteria`.

#### Scenario: A misspelled or omitted input is refused before the wire

- **WHEN** `socialtap#v1/tiktok/posts` runs with no `handle`, with
  `username` in place of `handle`, with a `handle` over 2048 characters, or
  with a `body`
- **THEN** each run fails INVALID_INPUT before any wire call

#### Scenario: Bounds are the vendor's

- **WHEN** `socialtap#v1/tiktok/posts` runs with `limit` 0 or 16,
  `max_credits` 0, or `max_age` -1
- **THEN** each run fails INVALID_INPUT
- **AND** `limit` 15, `max_credits` 1 and `max_age` 0 are accepted

#### Scenario: Analysis add-ons are refused

- **WHEN** any endpoint runs with `analysis`
- **THEN** the run fails INVALID_INPUT

#### Scenario: A single read takes no paging

- **WHEN** `socialtap#v1/tiktok/profile` runs with `cursor`
- **THEN** the run fails INVALID_INPUT

#### Scenario: Enumerated strings stay strings

- **WHEN** `socialtap#v1/x/search_posts` runs with `fill: true` (a boolean)
- **THEN** the run fails INVALID_INPUT, and `fill: "true"` is accepted

### Requirement: Catalog copy is the vendor's, and its cross-references stay inside the connector

Every doc SHALL carry a `docsUrl` of
`https://socialtap.dev/docs/reference/<platform>/<name with hyphens>/` and
the one category leaf of its platform. The provider SHALL carry the notes
true of every endpoint; the five endpoints that can cost more than their
base price SHALL say so in a note that names `max_credits`. Every endpoint
id a description or note names SHALL be one of this connector's.

#### Scenario: Provider notes reach every doc

- **WHEN** the bundle compiles
- **THEN** every doc's notes say that failed requests are not charged, that
  429 and 503 carry `error.details.retry_after`, that null means unknown,
  and how to continue a list with `page.next_cursor`

#### Scenario: A note names the price beyond the base

- **WHEN** the bundle compiles
- **THEN** the three transcript docs, `socialtap#v1/x/search_posts` and
  `socialtap#v1/youtube/posts` carry a note ending in "max_credits caps the
  charge", and no other doc does
