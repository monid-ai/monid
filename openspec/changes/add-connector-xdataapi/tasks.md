# Tasks: add-connector-xdataapi

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header, one credit pool, vendor claim,
      `items` evidence, error projection
- [x] 1.2 19 endpoints with strict input mirrors; page size defaults at the
      binding
- [x] 1.3 Provider-level fixtures, recorded 2026-12-29 and trimmed. One is
      synthetic: an empty search that the vendor charged for
- [x] 1.4 `provider.test.ts`: one table for the 19 endpoints (wire, usage,
      error, estimate, schema gate, live), plus the cache, empty and error
      cases
- [x] 1.5 `connectors/ids.lock.json`
- [x] 1.6 Live tests on 2026-12-29: 18 of 19 pass
- [ ] 1.7 Live test of `tweets/{id}/quotes`: the vendor answered 429 (its
      search capacity was full)
