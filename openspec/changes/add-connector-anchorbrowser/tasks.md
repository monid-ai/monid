# Tasks: add-connector-anchorbrowser

## 1. Provider

- [x] 1.1 provider.ts: `anchor-api-key` header auth, baseUrl, one
      `default` pool, `fromError` for the three error shapes
- [x] 1.2 `fromError`: answers about the operator's key or account
      (401, 402, 403, the two 429s) become `provider_unavailable` with no
      `raw`, matched on the bodies Anchor documents and, for the web task,
      on the status its lifecycle puts in the body as `refused`

## 2. Endpoints (2)

- [x] 2.1 web-unlocker: `POST /v1/tools/fetch/webpage`, `web-scraping`,
      PER_CALL 0.00095, 150 s / 160 s, strict body
- [x] 2.2 web-task: `POST /v1/tools/perform-web-task`, `agents` and
      `browser-automation`; lifecycle creates, runs in and ends its own
      session; COMPOSITE usage with the session's `credits_used` as the
      vendor claim; `max_steps` required, 1 to 120; `async: true` set in
      `toRequest`
- [x] 2.3 web-task: every run that used a browser settles on the session's
      receipt: COMPLETED, FAILED, a submit without a verdict (no answer, no
      workflow id, 408 or 5xx: the run stays open, the task is never sent
      twice) and `stop`; evidence counts the session's own `steps`
- [x] 2.5 web-task: a run that is already over ends its browser before it
      reads anything else; a refusal that names the session is answered in
      the connector's own words
- [x] 2.4 web-task input: `secret_values` and `tags` left out, `llm_timeout`
      mirrored, `max_steps` described at the binding

## 3. Fixtures + tests

- [x] 3.1 Recorded live 2026-12-07: unlocker 200 and 422, task completed,
      task out of steps (ids replaced, ended-session body cut to the fields
      the fns read)
- [x] 3.2 Recorded live 2026-12-29: a run stopped while its agent worked, a
      run whose browser ended under the agent, a wrong key on both
      endpoints
- [x] 3.3 Synthetic: workflow FAILED, task status unreadable, browser limit
      at creation, submit rejected, submit rate limited, submit refused for
      credits, in unknown words and in words that name the session, submit
      answered 503 and without a workflow id, submit failing at the
      transport, a failed run whose receipt read failed, a completed run
      whose end is late,
      transient status lookup, session end and receipt read retried (error
      status, transport failure, a receipt that is not final), a completed
      run surviving a later status error, a completed run whose answer
      stays unreadable, the session end retried under a status error and
      under a status outage, stop retried, stop unconfirmed, stop with an
      unread receipt, stop with a receipt that is not final, stop after a
      confirmed end and stop with an unreadable answer, unlocker out of
      credits and rate limited
- [x] 3.4 Tests: every recorded call is made (the session DELETE and the
      receipt read included), the session and task bodies the lifecycle
      sends, settle on the vendor claim with the derived cross-check, out of steps billed, failure and stop billed on the
      receipt, estimate, `max_steps` gate and its compiled description,
      strict bodies refusing tenancy, pricing and secrecy fields, http(s)
      URL gates, operator errors kept private, live runs and a live stop
      gated on `ANCHORBROWSER_API_KEY`

## 4. Wiring + docs

- [x] 4.1 OpenSpec proposal and spec (no contract change, so no design.md)
- [x] 4.2 `connectors/ids.lock.json`: the two new ids
- [x] 4.3 Verify: fmt, lint, check, ids:check, version:check, test, live
      tests, catalog smoke
