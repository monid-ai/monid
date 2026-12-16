# Tasks: add-connector-boomerang

## 1. Drill the vendor surface

- [x] 1.1 Pin base url, Bearer `bm_` auth, `POST /requests/single` bodies per
      job, `GET /requests/{id}` statuses (`In queue | Completed | Issue`)
- [x] 1.2 Verify the meter live: `creditsUsed` equals the list rate on a hit,
      0 on a miss (production, 2026-11-20 and 2026-12-04)
- [x] 1.3 Verify `Idempotency-Key` semantics: replay 200 with the same id, 409
      `IDEMPOTENCY_IN_PROGRESS`, 422 on a reused key with another body

## 2. Provider

- [x] 2.1 `provider.ts`: bearer auth, baseUrl, timeouts, `default` USD pool,
      `creditsUsed` consolidate, record-field strip, start + poll
- [x] 2.2 `schema/common.ts`: LinkedIn member and company URL fields

## 3. Endpoints (5)

- [x] 3.1 `linkedin/profile` — 0.005
- [x] 3.2 `linkedin/company` — 0.005
- [x] 3.3 `email/find` — 0.005, run 30 min / poll 30 s
- [x] 3.4 `email/find-from-linkedin` — 0.01, run 30 min / poll 30 s
- [x] 3.5 `phone/find` — 0.1

## 4. Fixtures + tests

- [x] 4.1 Record real hits for the four non-phone docs via `deno task record`
- [x] 4.2 Normalize them (request id, url bindings, storage links); phone hit
      synthetic; shared miss / issue / start-rejected / start-in-progress
- [x] 4.3 `lifecycle.test.ts`: shape, wire body + headers, estimates, hits,
      miss, Issue, rejected, in-progress, input rejection, gated live case
- [x] 4.4 `ids.lock.json` gains the five ids
- [x] 4.5 `deno task check`, lint, `deno test connectors/boomerang` green
