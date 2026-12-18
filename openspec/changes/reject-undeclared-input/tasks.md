# Tasks: reject-undeclared-input

## 1. Engine

- [x] 1.1 `engine/request.ts` `validateInput`: with no `queryParams`
      schema, any caller query key fails `INVALID_INPUT`; omitted or
      empty passes
- [x] 1.2 `engine/request.ts` `validateInput`: with no `body` schema, any
      caller body other than absent, `null` or `{}` fails `INVALID_INPUT`
- [x] 1.3 `engine/deno.json`: `0.6.1` → `0.6.2`

## 2. Connectors

- [x] 2.1 query schemas → `z.strictObject`: firecrawl
      `batch-scrape-status` and `crawl-status`; suzanne `model-download`;
      vaquill `divisions`, `section-body`, `section-changes`,
      `section-cited-by`, `section-cross-state`, `section-related`
- [x] 2.2 body schemas → `z.strictObject`: vaquill `count`, `resolve`,
      `search`, `sections`; suzanne `text-to-3d`, `photo-to-3d` and the
      shared `zParams`
- [x] 2.3 left open on purpose: apify, keenable, exa, firecrawl bodies

## 3. Tests

- [x] 3.1 a query key on an endpoint that declares none is
      `INVALID_INPUT` in `run` and `estimate`, and nothing reaches the
      transport; omitted and empty `queryParams` still run
- [x] 3.2 an object, array or string body on a POST that declares no
      body is `INVALID_INPUT` and nothing reaches the transport; absent,
      `null` and `{}` still run
- [x] 3.3 a lifecycle fn's own `utils.http` query still goes out on an
      endpoint with no query schema (existing list-spelling test)
- [x] 3.4 a probe of every compiled endpoint: no unknown query key reaches
      the transport, and an unknown body field reaches it only on the
      four connectors in 2.3
