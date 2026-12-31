# Tasks: add-connector-getprospect

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` auth, timeouts, six pools, neutral 503,
      balance removed, error shape
- [x] 1.2 Nine endpoints with strict inputs from the published OpenAPI
      document
- [x] 1.3 Add the 9 ids to `connectors/ids.lock.json`

## 2. Fixtures and tests

- [x] 2.1 Synthetic fixtures: a hit per endpoint, and the 200-shaped miss of
      the email finder, the verifier and the phone finder
- [x] 2.2 Replay tests: usage, estimates and strict input per endpoint; the
      shared rules in `provider.test.ts`
- [x] 2.3 Live tests gated on `GETPROSPECT_API_KEY`
- [ ] 2.4 Run the live tests with Monid's key
