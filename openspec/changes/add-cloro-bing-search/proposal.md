# Proposal: add-cloro-bing-search

## Why

cloro added Bing Search: `POST /v1/monitor/bing` returns the organic
results and the ads (text ads and shopping cards) of a Bing results page
and, on request, the AI Overview (Bing's AI summary at the top of the
page). They use the same shapes as cloro's Google Search `organicResults`,
`ads` and `aioverview`. The connector has Bing AI Mode, which returns the
AI answer page for a prompt, but it has no endpoint for the Bing results
page.

## What Changes

- **connectors/cloro/endpoints/bing**: add `cloro#monitor/bing`
  (`POST /v1/monitor/bing`). The body is `query` (at most 3,500 characters,
  the same limit as the Bing AI Mode prompt), `country` (it sets Bing's
  market; CN, KR and RU are cloro's own 400), and optional
  `pages` (1 to 10, default 1), `first` (the result to start at, from 1),
  `include.html` and `include.aioverview` (`true` or `{markdown}`). The
  endpoint has no `state`, `device`, `location` or `uule`. Every request
  returns the ads, with no flag and no extra credits.
- The description names the blocks that cloro added on 2026-12-08
  (`knowledgeGraph`, `peopleAlsoAsk`, `topStories` and others), and the notes
  say how pages are merged.
- The card is the Google Search card: 5 credits (3 base + 2 sync
  surcharge), plus 2 for each page after the first, plus 2 when
  `include.aioverview` is `true` or an object. cloro's `calculateCredits`
  charges the Google AI Overview add-on for Bing, also when Bing shows no
  AI summary. A page with nothing on it is free to the caller, by the Google
  Search rule (update-connector-cloro).
- It runs sync, as Google Search does: 1-2 pages took 2-8 s (drill
  2026-12-13).
- **connectors/cloro/provider.ts**: the summary, the description and the
  notes name Bing Search.
- **connectors/cloro/provider.test.ts**: cards, estimate, strict input,
  sync list, doc count 7.
- **connectors/ids.lock.json**: add `cloro#monitor/bing` by hand, for the
  reason in remove-cloro-copilot-perplexity design D2 (`--update` would
  also bring in the drift of other connectors).

## Impact

- New endpoint `cloro#monitor/bing`. Additive.
- No engine, schema or compiler change.
