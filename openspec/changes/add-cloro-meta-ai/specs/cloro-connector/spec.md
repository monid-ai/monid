# cloro-connector (delta)

## ADDED Requirements

### Requirement: Meta AI endpoint
`cloro#monitor/meta-ai` SHALL call `POST /v1/monitor/meta-ai` with a strict
body: `prompt` (1 to 10,000 characters), `country`, and optional `state` and
`include` with `markdown` and `html`.

#### Scenario: State targeting is an add-on
- **WHEN** `cloro#monitor/meta-ai` runs with `state` set
- **THEN** evidence is `{call: 1, state_targeting: 1}` and the card is 8
- **AND** with no `state`, evidence is `{call: 1}` and the card is 6

#### Scenario: Unknown fields and out-of-range values are rejected
- **WHEN** the body has `include.rawResponse`, no `country`, or a prompt
  longer than 10,000 characters
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

#### Scenario: An empty answer is free
- **WHEN** the answer is empty by the rule of the other answer engines
- **THEN** usage is 0 credits, also with `state` set

#### Scenario: A refused prompt
- **WHEN** Meta AI refuses the prompt and cloro answers 422 `PROMPT_REFUSED`
- **THEN** `isProviderError` is true and usage is
  `{credits: {}, evidence: {}}`

## MODIFIED Requirements

### Requirement: Each endpoint states cloro's rate card
Each endpoint SHALL declare a base line of the base credits plus 2 (sync
surcharge): ChatGPT 7, Gemini 6, AI Mode 6, Bing AI Mode 6, Meta AI 6,
Google 5, Bing Search 5, Google News 5. The add-on lines SHALL be counted by
estimate and evidence as cloro's `calculateCredits` counts them.

#### Scenario: Eight cloro docs
- **WHEN** the bundle is compiled
- **THEN** it has 8 cloro docs, `cloro#monitor/meta-ai` among them

### Requirement: Shared fns intern
The lifecycle relay and the error digest SHALL intern to one fnTable entry
each across the 8 docs.

#### Scenario: One entry per shared fn
- **WHEN** the bundle is compiled
- **THEN** the cloro docs carry one distinct key for `output.fromError`, and
  the relay is one key (see the run-mode requirement)

### Requirement: Run mode follows measured latency
`cloro#monitor/google`, `cloro#monitor/bing`, `cloro#monitor/google/news`
and `cloro#monitor/aimode` SHALL run sync, with no `lifecycle.poll`.
`cloro#monitor/chatgpt`, `cloro#monitor/gemini`,
`cloro#monitor/bing/aimode` and `cloro#monitor/meta-ai` SHALL run async: an
endpoint `lifecycle.start` that returns RUNNING with no IO, and a
`lifecycle.poll` that is the provider relay and makes the single
`/v1/monitor/*` call.

#### Scenario: The async start acknowledges
- **WHEN** the bundle is compiled
- **THEN** the four sync docs share the provider `lifecycle.start` key, and
  the four async docs share one `lifecycle.start` key
