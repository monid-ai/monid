# cloro-connector (delta)

## ADDED Requirements

### Requirement: An empty answer is free to the caller
Every cloro endpoint SHALL meter its base line as 1 when the 200 holds an
answer and 0 when it does not, and SHALL claim `X-Credits-Charged` only for
an answer. A 200 without a `result` object holds no answer. An empty answer
SHALL count no add-on line, so the run settles at 0 credits.

#### Scenario: A refusal from an answer engine
- **WHEN** ChatGPT, Gemini, AI Mode or Bing AI Mode returns a text under 160
  characters with no `sources`, no card and no `searchedPages`
- **THEN** usage is 0 credits with no `mismatch`, whatever the header says

#### Scenario: A short answer that returned something
- **WHEN** the text is under 160 characters with no `sources`, and one of
  `shoppingCards`, `inlineProducts`, `images`, `videos`, `map`, `places` and
  `ads` is not empty (in AI Mode, the list inside `ads`)
- **THEN** the receipt settles the run
- **AND** the same holds for a text that is not blank with `searchedPages`

#### Scenario: An empty Google page
- **WHEN** `cloro#monitor/google` returns a page where only
  `relatedSearches`, `searchInformation`, `html` or `localResultsMoreLink`
  hold something
- **THEN** usage is 0 credits, also with `pages` above 1 or the AI Overview
  add-on
- **WHEN** any other block holds something, `ads` included
- **THEN** the receipt settles the run

#### Scenario: A news search with no articles
- **WHEN** `cloro#monitor/google/news` returns an empty `newsResults`
- **THEN** usage is 0 credits

### Requirement: AI Mode does not take expandProducts
`cloro#monitor/aimode` SHALL reject `include.expandProducts`, which cloro
ignores since 2026-10-23.

#### Scenario: The removed field
- **WHEN** a request sends `include.expandProducts`
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

## MODIFIED Requirements

### Requirement: cloro provider definition with the header meter
The cloro provider SHALL declare name `cloro`, `request.baseUrl`
`https://api.cloro.dev/v1`, auth `presets.auth.bearer()`, timeouts 320 s
request / 330 s run (cloro starts no new attempt after 300 s, but one
already running can still finish), credit pool
`default` ("cloro credits"), a sync `lifecycle.start` that relays the
response and puts a valid non-negative decimal `X-Credits-Charged` header
into `state.data.creditsCharged`, and an `output.fromError` that digests
`{error: {code, message}}` into `{message, code?, raw}`. It SHALL NOT
declare a `usage.consolidate`: each endpoint claims the receipt itself.

#### Scenario: The claim settles the bill
- **WHEN** `cloro#monitor/chatgpt` returns an answer with
  `X-Credits-Charged: 9` for a request with `state`
- **THEN** usage is `{credits: {default: 9}, evidence: {call: 1,
  state_targeting: 1}}` with no `mismatch`

#### Scenario: A fractional receipt
- **WHEN** a ChatGPT answer with 3 loaded products returns
  `X-Credits-Charged: 8.5`
- **THEN** credits are `{default: 8.5}` and `mismatch.derived` is
  `{default: 7}`, because the response does not say how many products loaded

#### Scenario: No usable header
- **WHEN** the header is absent, empty, negative, not a plain decimal
  number, or above `Number.MAX_SAFE_INTEGER`
- **THEN** the claim is omitted and the card settles the run

#### Scenario: Vendor non-2xx is zero-billed data
- **WHEN** any endpoint receives a 401 with an `X-Credits-Charged` header
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is `{message, code, raw}`

### Requirement: Each endpoint states cloro's rate card
Each endpoint SHALL declare a base line of the base credits plus 2 (sync
surcharge): ChatGPT 7, Gemini 6, AI Mode 6, Bing AI Mode 6, Google 5, Google
News 5. The line is `call` in a COMPOSITE model, and the one line of a
PER_UNIT model on AI Mode, which has no add-on. The add-on lines SHALL be
counted by estimate and evidence as cloro's `calculateCredits` counts them,
except `shopping_product`: the estimate holds 4 products and the evidence
counts none.

#### Scenario: Google pages and AI Overview
- **WHEN** `cloro#monitor/google` runs with `pages: 3` and
  `include.aioverview: {}`
- **THEN** evidence is `{call: 1, extra_page: 2, ai_overview: 1}` and the
  card is 11

#### Scenario: Google url depth
- **WHEN** `cloro#monitor/google` runs with a `url` whose `num` is 30
- **THEN** `extra_page` is 2; a `num` of 250 caps at 9 extra pages

#### Scenario: AI Mode is one price
- **WHEN** `cloro#monitor/aimode` returns an answer
- **THEN** evidence is `{RESULT: 1}` and the card is 6

### Requirement: Shared fns intern
The lifecycle relay and the error digest SHALL intern to one fnTable entry
each across the 6 docs. The four answer engines SHALL share one
`usage.evidence` entry and one `usage.consolidate` entry.

#### Scenario: One entry per shared fn
- **WHEN** the bundle is compiled
- **THEN** every cloro doc carries a `usage.consolidate`, the answer engines
  carry the same one, and `output.fromError` is one key
