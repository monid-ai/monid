# Tasks: update-connector-unlimitedscrapers

## 1. Vendor surface

- [x] 1.1 Read the rates, the billing rules and each endpoint's flags
      (https://unlimitedscrapers.com/docs.md, 2026-12-30)
- [x] 1.2 Four live answers for a target that is missing or hidden
      (2026-12-27): account, sound, hashtag, following list

## 2. Connector

- [x] 2.1 `provider.ts`: base rate, `cost_usd` stripped, notes, description
      and header comment
- [x] 2.2 Own `usage.model` on `search-videos`, `video-comments`,
      `search-users`, `hashtag` and `hashtag-search`
- [x] 2.3 Notes of the ten endpoints that take a target; the `hashtag`
      parameter in `schema/common.ts`
- [x] 2.4 `count` on `search-videos`: parameter text and description

## 3. Tests

- [x] 3.1 `provider.test.ts`: the price of each endpoint as a literal, for a
      result, an empty result and the estimate; `cost_usd` never moves the
      price and never reaches the caller
- [x] 3.2 The four live answers settle one call at the endpoint's price and
      keep their flag and message
- [x] 3.3 No text calls a lookup that finds nothing uncharged
- [x] 3.4 `deno fmt --check`, `deno lint`, `deno task check`,
      `deno task ids:check` and `deno task test` pass
