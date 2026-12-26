# Tasks: add-connector-anchorbrowser

## 1. Provider

- [x] 1.1 provider.ts: `anchor-api-key` header auth, baseUrl, one
      `default` pool, `fromError` for the three error shapes

## 2. Endpoints (2)

- [x] 2.1 web-unlocker: `POST /v1/tools/fetch/webpage`, `web-scraping`,
      PER_CALL 0.00095, 150 s / 160 s
- [x] 2.2 web-task: `POST /v1/tools/perform-web-task`, `agents`; lifecycle
      creates, runs in and ends its own session; COMPOSITE usage with the
      session's `credits_used` as the vendor claim; `max_steps` required,
      1 to 120; `async: true` set in `toRequest`

## 3. Fixtures + tests

- [x] 3.1 Recorded live 2026-12-07: unlocker 200 and 422, task completed,
      task out of steps (ids replaced, ended-session body cut to the four
      fields the fns read)
- [x] 3.2 Synthetic: workflow FAILED, browser limit at creation, submit
      rejected, submit failing at the transport, transient status lookup,
      session end and receipt read retried (error status and transport
      failure), a completed run surviving a later status error, stop
      retried and stop unconfirmed
- [x] 3.3 Tests: every recorded call is made (the session DELETE included),
      settle on the vendor claim with the derived cross-check, out of steps
      billed, failure zero-billed, estimate, `max_steps` gate, strict body
      refusing tenancy and pricing fields, http(s) URL gates, retried end
      and receipt, live runs gated on
      `ANCHORBROWSER_API_KEY`

## 4. Wiring + docs

- [x] 4.1 OpenSpec proposal and spec (no contract change, so no design.md)
- [x] 4.2 `connectors/ids.lock.json`: the two new ids
- [x] 4.3 Verify: fmt, lint, check, test, live tests, catalog smoke
