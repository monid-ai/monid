# Tasks: add-connector-mapsdataai

## 1. Provider + schemas

- [x] 1.1 provider.ts: bearer auth, baseUrl, 30 s timeouts, one `default`
      pool ("MapsData leads"), provider-level FREE, error-envelope
      `fromError` with the account errors rewritten (D7)
- [x] 1.2 jobs/schema/inputs.ts: strict mirror of `ScrapeCreate`, minus
      `client_id` (design D1); `limit_basis` pinned to `emails` at the
      binding, since the vendor default varies by account

## 2. Endpoints (4)

- [x] 2.1 jobs: POST /jobs, async start/poll/stop on the endpoint, the
      emails-only CSV link (D2), the job cut to what the caller may see
      (D3), PER_UNIT RESULT counted from `email_count` (D4), a stop that
      settles (D5), `total_limit` required and at most 50,000 (D8),
      country enum
- [x] 2.2 categories: GET /categories, `q` required at the binding,
      country enum
- [x] 2.3 categories/validate: GET /categories/validate, country enum
- [x] 2.4 regions: GET /regions, country enum

## 3. Fixtures + tests

- [x] 3.1 Synthetic chains: succeeded, transient, no-emails,
      allowance-cut, export-failed, failed, stopped, submit-rejected,
      unauthorized, dry-run, and the three lookups. The jobs carry every
      link, id and limit a real one does, with made-up values
- [x] 3.2 Tests: provenance, lifecycle placement, the whole output of every
      ending, settle and estimate, status reads that fail, a stop that
      settles, reads on or ends unresolved, account errors, zero-billed
      errors, schema gates and their complement, live (the three lookups and
      a dry run, gated on `MAPSDATAAI_API_KEY`)
- [ ] 3.3 Replace synthetic fixtures via `deno task record` once the
      platform's MapsData key exists

## 4. Wiring + docs

- [x] 4.1 ids.lock.json: the four new ids
- [x] 4.2 OpenSpec proposal / design / spec
