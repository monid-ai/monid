# Tasks: update-connector-cloro

## 1. Vendor surface

- [x] 1.1 Read the rate card (https://cloro.com/docs/guides/providers), the
      changelog and the error guide ("Empty responses from AI providers")
- [x] 1.2 Record real answers: ChatGPT shopping, two short Gemini answers,
      AI Mode, Bing AI Mode, an empty Google page

## 2. Connector

- [x] 2.1 ChatGPT: the new card, a fractional receipt
- [x] 2.2 `schema/usage.ts`: the empty-answer test for the answer engines and
      for a results page
- [x] 2.3 Every endpoint: a metered base line and its own `consolidate`;
      `provider.ts` drops the provider-level one
- [x] 2.4 AI Mode: drop `expandProducts`
- [x] 2.5 Display names, descriptions, notes, docs links, timeouts

## 3. Tests

- [x] 3.1 The empty-answer case table against every answer engine, with and
      without a receipt; Google Search and Google News cases
- [x] 3.2 Real recordings settle on the receipt, or at 0 when empty
- [x] 3.3 `expandProducts` is an `INVALID_INPUT`
- [x] 3.4 `deno task check` and `deno test -A connectors/cloro` pass
