# Tasks: add-connector-virlo

## 1. Drill the vendor surface

- [x] 1.1 Read the published OpenAPI (https://api.virlo.ai/openapi.json,
      2026-12-04) and the credit table (https://dev.virlo.ai/docs/credits)
- [x] 1.2 Pick fourteen synchronous, shared-data endpoints and the
      one-time research agent; leave out every per-account route
      (proposal Non-goals)

## 2. Author

- [x] 2.1 `connectors/virlo/provider.ts`: bearer auth, one credit pool
- [x] 2.2 Fifteen endpoints with strict input mirrors
- [x] 2.3 Both searches: `scope` fixed to `virlo_library` in
      `input.toRequest`; one-page estimate, 0|1 evidence on results
- [x] 2.4 Research agent: `is_recurring: false` fixed in
      `input.toRequest`; lifecycle start / poll / stop; composite usage
      (50 per run, 100 for Data Intelligence)
- [x] 2.5 Add the fifteen ids to `connectors/ids.lock.json`

## 3. Fixtures and tests

- [x] 3.1 Record live calls with a Virlo key
      (`VIRLO_CREDENTIALS_API_KEY`); charges checked against the vendor's
      ledger (flat reads and searches to the credit; the agent run 50)
- [x] 3.2 Shape synthetic agent chains from the recording: a failed run,
      a 402 at creation, a transient status lookup, a refused (404)
      status lookup, a stop that settles, a stop that cannot see the agent
- [x] 3.3 `provider.test.ts`: rate table literals, one host and header,
      fn provenance, twelve flat replays, a zero-billed vendor 4xx for
      each, gated live calls, strict input refusals
- [x] 3.4 `endpoint.test.ts` for both searches and the agent job
- [x] 3.5 `deno task check && deno task test` pass with no network
