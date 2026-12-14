# Tasks: add-connector-unlimitedscrapers

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header auth, one swappable
      `BASE_URL` constant, one USD pool, one flat provider
      `PER_CALL` model at $0.0005 and `consolidate` (strip
      `credits_used`/`credits_remaining`, claim nothing),
      provider `fromError`, 45 s timeouts (vendor: 25 s shared upstream
      deadline + up to 15 s username / short-link lookup)
- [x] 1.2 `schema/common.ts`: shared query fragments (incl. `raw`,
      `fields`); `schema/outputs.ts`: loose output documentation
- [x] 1.3 Fifteen endpoint defs + strict per-endpoint query schemas on
      v2 (`/v2/tiktok/...`), each with a loose `output.schema`
- [x] 1.4 Synthetic fixtures (one happy chain per endpoint, one shared
      error chain), all well under the 32 KiB warning
- [x] 1.5 Per endpoint: happy replay, provider-error replay, schema gate
      (a near-valid bad input and unknown keys rejected, the near twin
      accepted) and gated live test; provider
      test for the flat price, the estimate, empty results billed,
      the meter never moving the price, `raw`/`fields` on every endpoint,
      every documented error status, and fn interning
- [x] 1.6 `deno task check && deno task test` pass with no network
- [x] 1.7 One live run per endpoint against v2 (all 15 settle $0.0005;
      a 404 settles 0)
