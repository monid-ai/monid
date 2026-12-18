# cloro-connector (delta)

## MODIFIED Requirements

### Requirement: Each endpoint states cloro's rate card
Each endpoint SHALL declare a base line of the base credits, with no sync
surcharge: ChatGPT 5, Gemini 4, AI Mode 4, Bing AI Mode 4, Meta AI 4,
Google 3, Bing Search 3, Google News 3, Google product 1. The line is `call`
in a COMPOSITE model, and the one line of a PER_UNIT model on AI Mode and
Google product, which have no add-on. The add-on lines SHALL be counted by
estimate and evidence as cloro's `calculateCredits` counts them, except
`shopping_product`: the estimate holds 4 products and the evidence counts
none.

#### Scenario: The card without a receipt
- **WHEN** `cloro#monitor/chatgpt` returns an answer without
  `X-Credits-Charged` for a request with `state`
- **THEN** usage is `{credits: {default: 7}, evidence: {call: 1,
  state_targeting: 1}}`

#### Scenario: The estimate
- **WHEN** a `cloro#monitor/google` request asks for 4 pages and the AI
  Overview
- **THEN** the estimate is `{default: 11}`
