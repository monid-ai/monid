# cloro-connector (delta)

## ADDED Requirements

### Requirement: Bing Search endpoint
`cloro#monitor/bing` SHALL call `POST /v1/monitor/bing` with a strict body:
`query` (1 to 3,500 characters), `country`, and optional `pages` (1 to 10,
default 1), `first` (an integer from 1) and `include` with `html` and
`aioverview` (a boolean or `{markdown}`).

#### Scenario: The AI Overview is an add-on
- **WHEN** `cloro#monitor/bing` runs with `include.aioverview` set to
  `true` or to an object
- **THEN** evidence is `{call: 1, ai_overview: 1}` and the card is 7
- **AND** with `include.aioverview: false` or no `aioverview`, evidence is
  `{call: 1}` and the card is 5

#### Scenario: Extra pages are an add-on
- **WHEN** `cloro#monitor/bing` runs with `pages: 3` and
  `include.aioverview: true`
- **THEN** evidence is `{call: 1, extra_page: 2, ai_overview: 1}` and the
  card is 11
- **AND** `first` does not change the evidence or the card

#### Scenario: An empty page is free
- **WHEN** no block of the page holds anything, by the Google Search rule
- **THEN** usage is 0 credits, also with extra pages or the AI Overview

#### Scenario: Google-only fields and out-of-range values are rejected
- **WHEN** the body has `device`, `state`, `gl`, `include.paaAioverview`,
  no `country`, `pages` outside 1 to 10, `first` below 1, or a query longer
  than 3,500 characters
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

## MODIFIED Requirements

### Requirement: Each endpoint states cloro's rate card
Each endpoint SHALL declare a base line of the base credits plus 2 (sync
surcharge): ChatGPT 7, Gemini 6, AI Mode 6, Bing AI Mode 6, Google 5, Bing
Search 5, Google News 5. The add-on lines SHALL be counted by estimate and
evidence as cloro's `calculateCredits` counts them.

#### Scenario: Seven cloro docs
- **WHEN** the bundle is compiled
- **THEN** it has 7 cloro docs, `cloro#monitor/bing` among them

### Requirement: Shared fns intern
The lifecycle relay and the error digest SHALL intern to one fnTable entry
each across the 7 docs.

#### Scenario: One entry per shared fn
- **WHEN** the bundle is compiled
- **THEN** the cloro docs carry one distinct key for `output.fromError`, and
  the relay is one key (see the run-mode requirement)

### Requirement: Run mode follows measured latency
`cloro#monitor/google`, `cloro#monitor/bing`, `cloro#monitor/google/news`
and `cloro#monitor/aimode` SHALL run sync, with no `lifecycle.poll`.
`cloro#monitor/chatgpt`, `cloro#monitor/gemini` and
`cloro#monitor/bing/aimode` SHALL run async: an endpoint `lifecycle.start`
that returns RUNNING with no IO, and a `lifecycle.poll` that is the
provider relay and makes the single `/v1/monitor/*` call.

#### Scenario: The sync start is the relay
- **WHEN** the bundle is compiled
- **THEN** the four sync docs share the provider `lifecycle.start` key, and
  the three async docs share one `lifecycle.start` key
