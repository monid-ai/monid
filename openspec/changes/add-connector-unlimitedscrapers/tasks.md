# Tasks: add-connector-unlimitedscrapers

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header auth,
      `https://api.unlimitedscrapers.com/v1`, one credits pool, provider
      `consolidate` (claim `credits_used`, strip `credits_remaining`),
      provider `fromError`, 45 s timeouts (vendor: 25 s shared upstream
      deadline + up to 15 s username / short-link lookup)
- [x] 1.2 `schema/common.ts`: shared query fragments
- [x] 1.3 Sixteen endpoint defs + strict per-endpoint query schemas; leaf
      PER_CALL at 1 credit each
- [x] 1.4 Synthetic fixtures (one happy chain per endpoint, one shared
      error chain), all well under the 32 KiB warning
- [x] 1.5 Replay + strict-schema + gated-live tests per endpoint; provider
      test for the rate table, zero/missing meter, empty pages, mismatch,
      every documented error status, and fn interning
- [x] 1.6 `deno task check && deno task test` pass with no network
