# Tasks: add-cloro-google-product

## 1. Vendor surface

- [x] 1.1 Read the request body, the card and the errors
      (https://cloro.com/docs/api-reference/endpoint/google/product)
- [x] 1.2 Record a product, an expired token and an unknown token, and
      measure the latency

## 2. Connector

- [x] 2.1 Add `endpoints/google-product/` (`cloro#monitor/google/product`),
      sync run, a flat card of 3
- [x] 2.2 `provider.ts`, Google Search and AI Mode point to it

## 3. Tests and lock

- [x] 3.1 `provider.test.ts`: card, estimate, strict input, empty case, sync
      list, doc count 9, the recordings
- [x] 3.2 `ids.lock.json`: add `cloro#monitor/google/product` (see
      remove-cloro-copilot-perplexity design D2)
- [x] 3.3 `deno task check` and `deno test -A connectors/cloro` pass
