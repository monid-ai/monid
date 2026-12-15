# Proposal: add-cloro-meta-ai

## Why

cloro added Meta AI: `POST /v1/monitor/meta-ai` runs a prompt on Meta AI
(meta.ai) in a chosen country and returns the answer `text`, the cited
`sources` and the inline `citationPills`, and on request the `markdown`
and a URL to the `html`. The result has the same shape as Bing AI Mode, and
can also carry `searchedPages`, `searchQueries`, `mapSearchQueries`,
`searchSteps`, `map`, `places` and `socialEntities`. Since 2026-12-14
`searchQueries` holds the web searches Meta AI ran, `mapSearchQueries` its
searches for places and `searchSteps` the step labels, which `searchQueries`
held before.
The connector has the other cloro AI answer engines (ChatGPT, Gemini, AI
Mode, Bing AI Mode), but it has no endpoint for Meta AI.

## What Changes

- **connectors/cloro/endpoints/meta-ai**: add `cloro#monitor/meta-ai`
  (`POST /v1/monitor/meta-ai`). The body is `prompt` (at most 10,000
  characters), `country` (the countries Meta AI does not serve are cloro's
  own 400), and optional `state` (US only) and `include` with `markdown` and
  `html`. The body has no `rawResponse`.
- The card is 6 credits (4 base + 2 sync surcharge), plus 2 when `state`
  is set. This is the Bing AI Mode card. An empty answer is free to the
  caller, by the rule of the other answer engines (update-connector-cloro).
- It runs async on monid's side, as the other AI answer engines do. It
  answered in 7-19 s (drill 2026-12-13), but cloro's own retries inside one
  call can take minutes.
- cloro uses Meta AI without a login. Meta AI then refuses most English
  'best X' prompts with a 422 `PROMPT_REFUSED`, which is not charged. A retry
  does not help. The endpoint notes say so.
- **connectors/cloro/provider.ts**: the summary, the description and the
  notes name Meta AI.
- **connectors/cloro/provider.test.ts**: cards, estimate, strict input,
  async list, doc count 8.
- **connectors/ids.lock.json**: add `cloro#monitor/meta-ai` by hand, for
  the reason in remove-cloro-copilot-perplexity design D2.

## Impact

- New endpoint `cloro#monitor/meta-ai`. Additive.
- No engine, schema or compiler change.
