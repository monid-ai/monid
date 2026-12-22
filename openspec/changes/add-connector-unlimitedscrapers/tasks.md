# Tasks: add-connector-unlimitedscrapers

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header auth, one swappable
      `BASE_URL` constant, one USD pool, one flat provider
      `PER_CALL` model at $0.0005 and `consolidate` (strip
      `credits_used`/`credits_remaining`, claim nothing),
      provider `fromError`, timeouts (30 s request / 40 s run since 2.4)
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

## 2. Monid review (MON-927)

- [x] 2.1 Endpoint ids follow Monid's hosted catalog names via `endpoint`
      (`/tiktok/profile` ... `/tiktok/search-hashtag`); request paths stay
      the vendor's; `connectors/ids.lock.json` updated.
- [x] 2.2 No price in any summary, description or note (Monid callers pay
      Monid's card; inspect shows it); the "402 insufficient_credits, top
      up" note removed (operator account).
- [x] 2.3 `fromError` returns `message`, `code`, `retryable` only.
- [x] 2.4 Timeouts 30 s request / 40 s run and `Accept: application/json`,
      as Monid's hosted adaptor.

## 3. Monid review, round 2 (MON-927, 2026-12-17)

- [x] 3.1 `schema/common.ts`: `zMusicId` accepts a numeric sound id (1-32
      digits) or a `tiktok.com/music/<title>-<id>` URL (the pattern of
      Monid's hosted adaptor); `zQuery` keeps `.max(200)` and its
      description says "up to 200 bytes (UTF-8; about 66 Chinese or
      Japanese characters)"; a shared `zSecUserId` (max 256) replaces the
      inline copies in followers and following.
- [x] 3.2 Inputs: `search-videos` gains `count` (1-50, "TikTok may return
      fewer"); `user-profile` and `user-posts` gain
      `sec_user_id: zSecUserId.optional()`.
- [x] 3.3 Copy: song and song-videos say `music_id` is a numeric id or a
      tiktok.com/music URL; search-keyword lists `count`; profile and
      profile-videos list `sec_user_id`; "up to 200 characters" becomes
      "up to 200 bytes" wherever it appears. Every input a description or
      note offers is accepted by the schema and covered by a test.
- [x] 3.4 `provider.ts` `output.fromError`, a closed term (code list and
      vendor-path map inline, no Set/Map): caller-facing codes keep
      `{message, code, retryable}` with vendor paths rewritten; every other
      code returns `{code: "provider_unavailable", message: "Service
      temporarily unavailable. Retry later."}`. The header comment and the
      provider notes say so.
- [x] 3.5 Tests: schema gates for 3.1-3.2 (sound URL accepted and "abc"
      rejected on song and song-videos; `count` 50 / 51 on search-keyword;
      `sec_user_id` on profile and profile-videos; a 200-character query
      accepted, 201 rejected, 100 Chinese characters accepted);
      `provider.test.ts` error table: caller codes
      keep the vendor's message, the five account codes and an unknown
      code are neutral, the hashtag 404 message is rewritten.
- [x] 3.6 This proposal, spec and tasks in the same commit as the code;
      `deno task check`, `deno task ids:check` (ids unchanged) and
      `bash scripts/test-ci.sh` pass.
- [ ] 3.7 On the owner's word: push to the vendor branch, refresh the PR
      description, reply to the three review comments (English drafts
      first).
