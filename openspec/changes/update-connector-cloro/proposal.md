# Proposal: update-connector-cloro

## Why

cloro changed its prices and its endpoints after the connector was added:

- ChatGPT `rawResponse`, `searchQueries` and `ads` are free, and `shopping`
  costs 0.5 credits for each product whose offers load. The receipt can be
  fractional.
- AI Mode ignores `include.expandProducts` since 2026-10-23. A caller that
  sends it gets a normal answer with no merchant offers.
- The docs moved from `cloro.dev` to `cloro.com`.

cloro also charges a 200 that holds nothing: a search page with no results,
or a refusal from an AI assistant. Its error guide tells clients to detect
those answers by their shape. A caller must not pay for them.

## What Changes

- **ChatGPT card**: `call` 7, `state_targeting` +2, `shopping_product` +0.5.
  The count of products that loaded is not in the response, so the estimate
  holds 4 and `X-Credits-Charged` settles the charge. The header is read as
  a decimal number.
- **An empty answer is free to the caller**, with every add-on:
  - ChatGPT, Gemini, AI Mode, Bing AI Mode: no sources and a text under 160
    characters. Such an answer is billed when it has a card
    (`shoppingCards`, `inlineProducts`, `images`, `videos`, `map`, `places`,
    `ads`), or a text and `searchedPages`.
  - Google Search: no block on the page holds anything. `relatedSearches`,
    `searchInformation`, `html` and `localResultsMoreLink` do not count. Ads
    do.
  - Google News: no articles.

  The base line becomes PER_UNIT, counted 1 or 0, and each endpoint has its
  own `usage.consolidate`, which claims the receipt only for an answer that
  holds something. This is the vaquill `#search` posture. The provider-level
  `consolidate` is removed, because every endpoint now has its own.
- **AI Mode**: `include.expandProducts` and the `expanded_product` line are
  removed. The schema is strict, so a request that still sends the field is
  an `INVALID_INPUT` and nothing is charged. The card is a flat 6.
- **Text**: Bing AI Mode names the fields of `sources`, the `site:` and
  `url:` limit, the 422 `PROMPT_REFUSED` and its countries. Gemini names
  `images`, `videos`, `places`, `shoppingCards`, `searchedPages` and its
  countries. ChatGPT says why `ads` is almost always empty, and that
  `sources` is every page ChatGPT used: `footnote: false` marks a page the
  answer links. ChatGPT also says that a prompt whose answer it withdraws on
  every attempt is a 422 `PROMPT_REFUSED`, not charged, and that `legacy`
  fills `searchQueries` and `mapSearchQueries` only with
  `include.searchQueries`. Google Search says which shopping cards carry a
  `productResultToken`, that the AI Overview add-on is charged also when
  Google shows none, that a `url` needs a country, and that a page holds 6-9
  organic results, so a top 10 is two pages (`pages: 2`, or `num=20` in a
  `url`), with `position` running on across pages; it also says how long a
  call takes. `include.html` is a URL that expires after 24 hours, not the
  HTML. `country` is uppercase. The provider summary and description name
  Google News.
- **Display names** say what the endpoint does: Ask ChatGPT, Ask Gemini, Ask
  Google AI Mode, Ask Bing AI Mode, Search Google, Search Google News.
- **Docs links** point to `cloro.com`. The API stays at `api.cloro.dev`.
- **Timeouts**: 320 s per request and 330 s per run. cloro starts no new
  attempt after 300 s, but an attempt already running can still finish and is
  charged, so a 300 s request timeout could drop a paid answer.
- **Fixtures**: real recordings of a ChatGPT shopping answer (receipt 8.5),
  a short Gemini answer with images, a one-word Gemini answer, an AI Mode
  answer, a Bing AI Mode answer and an empty Google page.

## Impact

- Breaking for a caller that sends `include.expandProducts`. cloro already
  ignores it.
- No id changes. No engine, schema or compiler change.
