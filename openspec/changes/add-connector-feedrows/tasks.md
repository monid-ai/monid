# Tasks: add-connector-feedrows

- [x] 1.1 `provider.ts`: auth, one credit pool, receipt as evidence and claim,
      `fromError`, timeouts (90 s request, 95 s run; FeedRows itself answers
      or gives up within 80 s)
- [x] 1.2 Eight endpoints with strict query schemas mirrored from the vendor's
      OpenAPI file, and loose `output.schema` documentation
- [x] 1.3 Synthetic fixtures: a page with rows, one without and a provider
      error per endpoint, one shared error chain
- [x] 1.4 `endpoint.test.ts` per endpoint: rows, no rows, provider error, input
      gate with near twins, gated live test. `provider.test.ts`: provenance,
      the estimate, all documented error codes, a missing receipt
- [x] 1.5 `deno fmt --check`, `deno lint`, `deno task check`,
      `deno task ids:check` and the whole test suite pass with no network
- [x] 1.6 One live run per endpoint through the engine: eight of eight answered
      with rows and settled one credit
