# Tasks: add-connector-omakase

## 1. Provider

- [x] 1.1 `provider.ts`: bearer auth, base url, credit pool, `credits_used`
      claim, error digest
- [x] 1.2 `schema/common.ts`: company id and limit

## 2. Endpoints (3)

- [x] 2.1 `companies/search`: free, at least one filter
- [x] 2.2 `companies/enrich`: 0.2 credit per match, exactly one identifier
- [x] 2.3 `companies/emails`: 1 credit per address, `limit` required
- [x] 2.4 Add the 3 ids to `connectors/ids.lock.json`

## 3. Fixtures and tests

- [x] 3.1 Synthetic fixtures only, fictional companies and example domains
- [x] 3.2 Replay tests: settlement, zero charge, charge below the count, meter
      absent, mismatch, empty, miss, provider error, estimate, schema gate,
      wire request
- [x] 3.3 Live tests for all three endpoints, gated on `OMAKASE_API_KEY`; the
      paid ones read twice and expect the second read to be charged again
- [x] 3.4 `paid-read.test.ts`: a lost answer is one request and a 502 result

## 4. Checks against the released API

- [x] 4.1 Live tests of `companies/search` and `companies/enrich` with a relay
      key, 2026-12-31 (a standard key fails them, as its repeat reads are free)
- [x] 4.2 Live test of a charged `companies/emails` read, 2026-12-31: one address,
      1 credit, charged again on the second read. To repeat it, set
      `OMAKASE_LIVE_MAILBOX_COMPANY_ID` to the id of a company that has a
      mailbox, then run `deno task test:live connectors/omakase` with a relay
      key (at most 2.4 credits). Without the id the test is ignored, and with an
      empty list it fails.
- [x] 4.3 Compare the released `/openapi.json` with `schema/`
- [x] 4.4 The documentation url answers
- [x] 4.5 Remove the not-available wording

## 5. Before hosting

- [ ] 5.1 A relay key is issued to Monid
- [ ] 5.2 Agree on payment, markup, response storage and deletion requests
- [ ] 5.3 Sign the written agreement TechHub's terms require for relaying data
