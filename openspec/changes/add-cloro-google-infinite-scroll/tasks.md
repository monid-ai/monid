# Tasks: add-cloro-google-infinite-scroll

## 1. Vendor surface

- [x] 1.1 Read `infiniteScroll` and the new `pages` limit in the OpenAPI spec
      (https://cloro.com/docs/api-reference/endpoint/monitor-google#results-past-page-3)

## 2. Connector

- [x] 2.1 `schema/inputs.ts`: add `infiniteScroll`; update the `pages` and
      `url` descriptions
- [x] 2.2 `endpoint.ts`: update the description

## 3. Tests

- [x] 3.1 `provider.test.ts`: the `num=250` card on a phone with
      `infiniteScroll`, and 10 pages with `infiniteScroll` cost 23
- [x] 3.2 `deno task check` and `deno test -A connectors/cloro` pass
