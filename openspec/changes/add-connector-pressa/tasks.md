# Tasks: add-connector-pressa

## 1. Read the vendor surface

- [x] 1.1 Pin the four operations against `https://pressa.dev/openapi.json`
- [x] 1.2 List every field a success and an error body can carry, and sort
      them into the document's and the account's

## 2. Provider

- [x] 2.1 `provider.ts`: header auth, base url, the `default` pool, the error
      digest with its allowlist
- [x] 2.2 `connectors/categories.ts`: the `document-generation` leaf

## 3. Endpoints (4)

- [x] 3.1 `compile`: strict body, 90 s, PER_CALL, the success allowlist
- [x] 3.2 `template-render`: the same hook and billing, `data` left open
- [x] 3.3 `templates` and `template`: FREE

## 4. Fixtures and tests

- [x] 4.1 Record the free reads, the 404 and the 401 from production
- [x] 4.2 Record compile and render answers from a local run of the API
- [x] 4.3 Per endpoint: happy, provider error, schema gate, gated live test
- [x] 4.4 `provider.test.ts`: auth and error digest shared by all four, the
      output hook shared by the two that make a PDF, timeouts
- [ ] 4.5 Record compile and render answers with a real key and drop the
      `synthetic-` prefix (needs the Pressa account for Monid)

## 5. Verify

- [x] 5.1 fmt, lint, check, ids:check, version:check, test
