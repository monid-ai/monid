# Tasks: add-connector-leewou

## 1. Vendor surface

- [x] 1.1 Read the OpenAPI 3.1 spec (https://api.leewou.com/v1/openapi.json):
      base url, bearer auth, request bodies and query parameters, the error
      envelope, the job object, `X-Credits-Charged`, `X-Reused-Job`,
      `Prefer`, `Idempotency-Key`
- [x] 1.2 Read the rate card: the `**Cost:**` line of each operation
      (https://api.leewou.com/docs, 2026-12-09)
- [x] 1.3 Read the job timing: per-backend budgets, up to three backends,
      purchase intent's 45 minutes (D7)

## 2. Provider

- [x] 2.1 `provider.ts`: bearer auth, `/v1` baseUrl, timeouts, the header
      relay lifecycle with the one state schema, credit pool, receipt
      evidence and claim, `output.fromError`
- [x] 2.2 `schema/common.ts`: platform and creator fields
- [x] 2.3 `schema/job-lifecycle.ts`: the shared submit and poll (D3-D6)
- [x] 2.4 `influencers` leaf in `connectors/categories.ts`

## 3. Endpoints (16)

- [x] 3.1 Sync, billed: `creators/search`, `creators/report`,
      `creators/contacts`
- [x] 3.2 Jobs, billed: `creators/audience-overlap`, `creators/email-lookup`,
      `creators/reach-estimate`, `creators/purchase-intent`,
      `brands/collaborations`
- [x] 3.3 Free: `creators/lookup` and the seven `dictionaries/*`
- [x] 3.4 Add the 16 ids to `connectors/ids.lock.json`

## 4. Fixtures and tests

- [x] 4.1 Record a happy and a provider-error chain for every endpoint, plus
      the zero receipts (empty search page, unmatched email), a reused job
      and two failed jobs; pseudonymize private individuals (D9)
- [x] 4.2 Synthetic chains: a matched email, a reused job still running, a
      transient status read, plus the five added in review (D9)
- [x] 4.3 `x-reused-job` in `RECORDED_RES_HEADERS` (D5), its own commit
- [x] 4.4 `provider.test.ts`: the literal rate table (settled and ceiling
      per endpoint), fn provenance, job budgets
- [x] 4.5 `endpoint.test.ts` per endpoint: happy, zero or failed paths where
      they exist, provider error, estimate, the schema gate with a passing
      twin, live gated on `LEEWOU_API_KEY`

## 5. Review follow-up

- [x] 5.1 Search sends `exclude_hidden: false` on every request (D10);
      search fixtures re-recorded with it
- [x] 5.2 A submit lost in transit or answered `409 conflict` with
      `Retry-After` keeps the run open and the poll re-sends it under the
      same key, capped at 10 polls; a 409 without it settles as data (D4)
- [x] 5.3 A finished reused job settles 0 from `X-Reused-Job` (D5)
- [x] 5.4 A re-sent submit replayed with `X-Reused-Job` settles 0 (D5;
      Leewou's replay now repeats the header)
- [x] 5.5 The search wire test runs the compiled mapper through the
      engine and asserts the request it sends
- [x] 5.6 Every `409 conflict` on the submit is re-sent under the same
      key, with or without `Retry-After`; the header isn't documented on
      a 409, and a different body can't happen under the run's own key (D4)
- [x] 5.7 A status read lost in transit keeps polling, 15 seconds later,
      instead of ending the run with the job still running (D4)
- [x] 5.8 The report's data_collecting note says when to call again in
      minutes; the search keywords description follows the current spec
- [x] 5.9 A re-sent submit's 2xx settles like the first send's: a finished
      job at once with its receipt (0 when reused), no status read; one
      still processing read after `Retry-After` (D4)
- [x] 5.10 A gateway's answer to the first submit (502, 504, or a 408 or
      5xx without Leewou's envelope) is re-sent under the same key; Leewou's
      own error answer is still relayed at once (D4)
- [x] 5.11 The cap is 10 re-sends (11 submits), in the code, the tests and
      the spec (D4)

## 6. Hosting

- [ ] 6.1 Leewou provisions the operator key for monid's account
- [ ] 6.2 Run the live suite with that key
