# Tasks: reject-undeclared-query-params

## 1. Engine

- [x] 1.1 `engine/request.ts` `validateInput`: with no `queryParams`
      schema, any caller query key fails `INVALID_INPUT`; omitted or
      empty passes
- [x] 1.2 `engine/deno.json`: `0.6.1` → `0.6.2`

## 2. Connectors

- [x] 2.1 firecrawl `batch-scrape-status` and `crawl-status` query
      schemas → `z.strictObject`
- [x] 2.2 suzanne `model-download` query schema → `z.strictObject`
- [x] 2.3 vaquill `divisions`, `section-body`, `section-changes`,
      `section-cited-by`, `section-cross-state`, `section-related` query
      schemas → `z.strictObject`

## 3. Tests

- [x] 3.1 a query key on an endpoint that declares none is
      `INVALID_INPUT` in `run` and `estimate`, and nothing reaches the
      transport; omitted and empty `queryParams` still run
- [x] 3.2 a lifecycle fn's own `utils.http` query still goes out on an
      endpoint with no query schema (existing list-spelling test)
- [x] 3.3 a probe of every compiled endpoint with an unknown query key:
      none reaches the transport
