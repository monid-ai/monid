# Proposal: add-cloro-google-product

## Why

cloro replaced AI Mode's `include.expandProducts` with a product token.
Google Search and AI Mode return a `productResultToken` on a product, and
`POST /v1/monitor/google/product` takes it and returns the Google product
panel: the store offers, the specifications and the reviews. The connector
no longer has `expandProducts` (update-connector-cloro), so without this
endpoint a caller cannot get merchant offers.

## What Changes

- **connectors/cloro/endpoints/google-product**: add
  `cloro#monitor/google/product` (`POST /v1/monitor/google/product`). The
  body is `productResultToken` (1 to 512 characters) and nothing else: the
  token carries the country and the language.
- The card is a flat 3 credits (1 base + 2 sync surcharge). A response with
  an empty `productResults` is free to the caller, as the other empty
  answers are.
- It runs sync: it answered in 3-5 s (drill 2026-12-13).
- The notes say where a token comes from, that it can be used again within
  its 5 minutes and is billed each time, and what a 410, a 404 and a 502
  mean. Google Search and AI Mode point to the endpoint.
- **connectors/cloro/provider.ts**: the description and the notes name it.
- **Tests**: the card, the estimate, strict input, the empty case, the sync
  list, doc count 9, and real recordings of a product, an expired token and
  an unknown token, with the tokens removed.
- **connectors/ids.lock.json**: add `cloro#monitor/google/product` by hand,
  for the reason in remove-cloro-copilot-perplexity design D2.

## Impact

- New endpoint `cloro#monitor/google/product`. Additive.
- No engine, schema or compiler change.
