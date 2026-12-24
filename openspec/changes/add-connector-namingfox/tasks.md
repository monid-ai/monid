# Tasks: add-connector-namingfox

## 1. Connector

- [x] 1.1 `provider.ts`: bearer auth, base URL, credit pool, receipt
      evidence and claim, `output.fromError`
- [x] 1.2 `endpoints/searches`: input mirror of the OpenAPI `SearchIn`,
      lifecycle, estimate
- [x] 1.3 `domain-names` leaf in `connectors/categories.ts`
- [x] 1.4 `connectors/ids.lock.json`: `namingfox#searches`

## 2. Fixtures and tests

- [x] 2.1 Record a finished search, a 401 and a 400; synthetic filled,
      empty and failed searches
- [x] 2.2 `endpoint.test.ts`: happy, filled, empty, failed, refused
      submit, wire (retry key, defaults, failed reads), estimate per
      level, schema gate with a passing twin, live

## 3. Hosting

- [ ] 3.1 NamingFox sets up the account and key for Monid
- [ ] 3.2 Run the live test with that key
