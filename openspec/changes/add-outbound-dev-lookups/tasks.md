# Tasks: add-outbound-dev-lookups

- [x] 1. `people/profile`, `companies/enrich` and `people/enrich/contact`,
      each with its own `endpoint` over a shared native route
- [x] 2. Replay tests (found, not found, provider error, estimate, gate),
      wire tests in `provider.test.ts`, and a gated live test each
- [x] 3. The three ids added to `connectors/ids.lock.json`
- [ ] 4. Run the gated live tests against outbound.dev's production API
