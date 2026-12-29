# Tasks: add-connector-xdataapi

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header, one credit pool, vendor claim,
      `items` evidence, error projection
- [x] 1.2 19 endpoints with strict input mirrors; page size defaults at the
      binding
- [x] 1.3 Provider-level fixtures: one recorded 401, the others synthetic,
      written from the vendor's OpenAPI contract
- [x] 1.4 `provider.test.ts`: one table for the 19 endpoints (wire, usage,
      error, estimate, schema gate, live), plus the cache, empty and error
      cases
- [x] 1.5 `connectors/ids.lock.json`
- [ ] 1.6 Live tests, and recorded fixtures in place of the synthetic ones
      (needs a vendor key)
