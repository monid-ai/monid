# Tasks: add-connector-pressfront

## 1. Vendor surface

- [x] 1.1 Pin base url, bearer auth, the four operations and their schemas
      from the published OpenAPI (`https://pressfront.co/api/v1/openapi.json`)
- [x] 1.2 Verify the job protocol live: `POST /traces` 202 `{id, etaSec}`,
      `GET /traces/{id}?wait=25` long-polls, status
      `queued | running → done | thin | failed`, story and brief readable on
      done (2026-11-05, a real trace finished in 3 min 36 s)
- [x] 1.3 Verify the 404 `no_recent_trace` of the instant check live

## 2. Connector

- [x] 2.1 Provider: identity, auth, `default` pool in US dollars, fromError
- [x] 2.2 `instant/{handle}` PER_CALL 0.49
- [x] 2.3 `traces` async lifecycle (start / poll, no stop) PER_CALL 4.99
- [x] 2.4 `traces/{id}` FREE, `traces/{id}/{part}` PER_CALL 0.05

## 3. Tests and record

- [x] 3.1 Real demo-key recordings (invented trace) + two synthetic chains
- [x] 3.2 Replay tests: answered, searched then answered, zero-billed 404,
      done, failed, read, free status; live instant test with the demo key
- [x] 3.3 `ids.lock.json` updated (`deno task ids:check --update`)

## 4. Stories, plain words, the case card (2026-11-06)

- [x] 4.1 `pressfront#traces` takes exactly one of name / claim / text
      (+ files); settles `case`; skips `story` on a story trace
- [x] 4.2 `pressfront#understand` PER_CALL 0.05 (sync)
- [x] 4.3 `case` added to `pressfront#traces/{id}/{part}`
- [x] 4.4 Fixtures from Pressfront's own API code (case-target, case-rumor,
      understand-ok, understand-unclear, synthetic-trace-rumor-done); replay
      tests: name done with case, text story done, exactly-one gate, both
      case reads, understood, zero-billed unclear, text required
- [x] 4.5 `ids.lock.json` gains `pressfront#understand`
- [x] 4.6 Re-record `case-target` with the demo key once `/case` is live
      (2026-12-26)

## 5. API 1.6.0: page links, account lookup (2026-12-26)

- [x] 5.1 Descriptions name `page`, `picture`, `spreadsheet`, `pageUntil`
      (instant check, full trace, trace status); replay tests assert they
      pass through
- [x] 5.2 `pressfront#accounts/{handle}` PER_CALL 0.05 (sync), two replay
      tests
- [x] 5.3 Timings follow the live docs (check: usually 1 to 2 minutes;
      trace: usually 5 to 20 minutes); a marketplace story looks back up to
      90 days
- [x] 5.4 `ids.lock.json` gains `pressfront#accounts/{handle}`
- [x] 5.5 Left out: the evidence pack (added in 6) and the scheduled price
      of the instant check (see proposal)

## 6. Evidence pack (2026-12-26)

- [x] 6.1 `pressfront#traces/{id}/evidence/pack` PER_CALL 9.99, async:
      start / poll repeat the read until `ready` with a `url`; a failed
      build (503), no pack to come (409) and a story trace (422) bill 0
- [x] 6.2 The instant lifecycle sends the caller's query (`utils.request`),
      so `maxAgeHours` reaches the wire; it was dropped before
- [x] 6.3 Fixtures: `instant-max-age`, `evidence-pack-demo` (real, demo
      key); `synthetic-evidence-pack-ready` / `-failed` / `-story`.
      Replay tests: 4 for the pack, 1 for the instant query; a live test
      of the pack read with the demo key
- [x] 6.4 `ids.lock.json` gains the pack id, added by hand
- [ ] 6.5 `deno task ids:check` on CI (the scripts do not run on the
      Windows machine this was written on)
