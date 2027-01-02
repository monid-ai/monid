# Tasks: add-connector-clearcote

## 1. Provider + endpoint

- [x] 1.1 provider.ts: bearer auth, base URL, one `default` pool
      ("ClearCote micro-euros"), `consolidate` on `costEur.total`, and
      `fromError` for `{error, code?, retryAfterSec?}`
- [x] 1.2 endpoints/runs: strict body mirrored from /docs/runs and
      /docs/cloud (`maxGb` required), start/poll/stop on `/runs` and
      `/runs/<id>`, the billed-or-free split for ended runs, the output
      projection, PER_UNIT CREDIT usage with a `maxGb` + `maxSteps` estimate
- [x] 1.3 ids.lock.json: `clearcote#runs`

## 2. Fixtures

- [x] 2.1 Recorded live 2026-12-15 and trimmed: a schema run that failed but
      was billed, a run that hit `budget`, an invalid schema (400), an
      invalid key (401), an unknown run (404)
- [x] 2.2 Synthetic: succeeded (after a 503 lookup), expired, never started,
      no capacity (503)

## 3. Tests

- [x] 3.1 provider.test.ts: catalog and lock, provenance, the bearer wire,
      the micro-euro claim, both `fromError` shapes
- [x] 3.2 endpoints/runs/endpoint.test.ts: the exact wire body, whole
      output and usage for success and billed failures, the free endings,
      refusals, the estimate, schema gates, and a live test gated on
      `CLEARCOTE_API_KEY` (passes against the real API)
- [x] 3.3 `deno task check`, `deno lint` and `deno fmt --check` clean
