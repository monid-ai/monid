# cloro-connector (delta)

## ADDED Requirements

### Requirement: Google product endpoint
`cloro#monitor/google/product` SHALL call `POST /v1/monitor/google/product`
with a strict body: `productResultToken` (1 to 512 characters).

#### Scenario: One price
- **WHEN** the response holds a product in `result.productResults`
- **THEN** evidence is `{RESULT: 1}` and the card is 3

#### Scenario: No product
- **WHEN** `result.productResults` is empty or absent
- **THEN** usage is 0 credits, whatever the receipt says

#### Scenario: A token that does not work
- **WHEN** cloro answers 410 for an expired token or 404 for an unknown one
- **THEN** `isProviderError` is true, the output carries cloro's message, and
  usage is `{credits: {}, evidence: {}}`

#### Scenario: Other fields are rejected
- **WHEN** the body has no token, an empty or longer token, or a `country`
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

## MODIFIED Requirements

### Requirement: Each endpoint states cloro's rate card
Each endpoint SHALL declare a base line of the base credits plus 2 (sync
surcharge): ChatGPT 7, Gemini 6, AI Mode 6, Bing AI Mode 6, Meta AI 6,
Google 5, Bing Search 5, Google News 5, Google product 3. The line is `call`
in a COMPOSITE model, and the one line of a PER_UNIT model on AI Mode and
Google product, which have no add-on. The add-on lines SHALL be counted by
estimate and evidence as cloro's `calculateCredits` counts them, except
`shopping_product`: the estimate holds 4 products and the evidence counts
none.

#### Scenario: Nine cloro docs
- **WHEN** the bundle is compiled
- **THEN** it has 9 cloro docs, `cloro#monitor/google/product` among them

### Requirement: Shared fns intern
The lifecycle relay and the error digest SHALL intern to one fnTable entry
each across the 9 docs. The five answer engines SHALL share one
`usage.evidence` entry and one `usage.consolidate` entry, and Google Search
and Bing Search SHALL share one `usage.consolidate` entry.

#### Scenario: One entry per shared fn
- **WHEN** the bundle is compiled
- **THEN** every cloro doc carries a `usage.consolidate`, and
  `output.fromError` is one key

### Requirement: Run mode follows measured latency
`cloro#monitor/google`, `cloro#monitor/bing`, `cloro#monitor/google/news`,
`cloro#monitor/google/product` and `cloro#monitor/aimode` SHALL run sync,
with no `lifecycle.poll`. `cloro#monitor/chatgpt`, `cloro#monitor/gemini`,
`cloro#monitor/bing/aimode` and `cloro#monitor/meta-ai` SHALL run async: an
endpoint `lifecycle.start` that returns RUNNING with no IO, and a
`lifecycle.poll` that is the provider relay and makes the single
`/v1/monitor/*` call. `cloro#monitor/meta-ai` answered in 7-19 s, but runs
async because cloro's own retries inside one call can take minutes.

#### Scenario: The sync start is the relay
- **WHEN** the bundle is compiled
- **THEN** the five sync docs share the provider `lifecycle.start` key, and
  the four async docs share one `lifecycle.start` key
