# Proposal: add-cloro-meta-ai

## Why

cloro added Meta AI: `POST /v1/monitor/meta-ai` runs a prompt on Meta AI
(meta.ai) in a chosen country and returns the answer `text`, the cited
`sources` and the inline `citationPills`, and on request the `markdown`
and a URL to the `html`. The result has the same shape as Bing AI Mode.
The connector has the other cloro AI answer engines (ChatGPT, Gemini, AI
Mode, Bing AI Mode), but it has no endpoint for Meta AI.

## What Changes

- **connectors/cloro/endpoints/meta-ai**: add `cloro#monitor/meta-ai`
  (`POST /v1/monitor/meta-ai`). The body is `prompt` (at most 10,000
  characters), `country` (all countries except CN and RU), and optional
  `state` (US only) and `include` with `markdown` and `html`. The body has
  no `rawResponse`.
- The card is 6 credits (4 base + 2 sync surcharge), plus 2 when `state`
  is set. This is the Bing AI Mode card.
- It runs async on monid's side, as the other AI answer engines do. Its
  latency is not measured yet.
- cloro uses Meta AI without a login. Meta AI does not answer some product
  prompts ("best X") then, and those requests fail. A retry does not help.
  The endpoint notes say so.
- **connectors/cloro/provider.ts**: the summary, the description and the
  notes name Meta AI.
- **connectors/cloro/provider.test.ts**: cards, estimate, strict input,
  async list, doc count 8.
- **connectors/ids.lock.json**: add `cloro#monitor/meta-ai` by hand, for
  the reason in remove-cloro-copilot-perplexity design D2.

## Impact

- New endpoint `cloro#monitor/meta-ai`. Additive.
- No engine, schema or compiler change.
