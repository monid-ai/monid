# Tasks: add-connector-unlimitedscrapers

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header auth, one swappable
      `BASE_URL` constant, one credits pool ($0.0001), provider
      `estimate`/`evidence` (1 call, or 0 when `credits_used` is 0) and
      `consolidate` (claim `credits_used` as-is, strip
      `credits_remaining`),
      provider `fromError`, 45 s timeouts (vendor: 25 s shared upstream
      deadline + up to 15 s username / short-link lookup)
- [x] 1.2 `schema/common.ts`: shared query fragments
- [x] 1.3 Sixteen endpoint defs + strict per-endpoint query schemas; leaf
      PER_UNIT at the per-endpoint card (2-9 credits)
- [x] 1.4 Synthetic fixtures (one happy chain per endpoint, one shared
      error chain), all well under the 32 KiB warning
- [x] 1.5 Per endpoint: happy replay, provider-error replay, schema gate
      (a near-valid bad input and unknown keys rejected, the near twin
      accepted) and gated live test; provider
      test for the rate table, the estimate, empty results settling 0,
      the missing-meter fallback, mismatch,
      every documented error status, and fn interning
- [x] 1.6 `deno task check && deno task test` pass with no network
- [x] 1.7 One live run per endpoint against the Monid deployment (all 16
      settle their card; an empty user search and a 404 settle 0)
