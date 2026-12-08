# Tasks: add-connector-lobstr

## 1. Provider

- [x] 1.1 `provider.ts`: meta + 4 shared notes, Bearer auth, baseUrl,
      credits pool, `usage.estimate` (one page), `usage.evidence` (a page
      when `count` > 0), `usage.consolidate` (claim `cost.credits`, strip
      `cost` and `balance`), `output.fromError` (D3, D5)
- [x] 1.2 `schema/run.ts`: `zLimit`

## 2. Endpoints (53)

- [x] 2.1 `scripts/lobstr-scaffold.ts` + `deno task lobstr:scaffold` (D2)
- [x] 2.2 53 endpoints generated; 21 operations needing an account skipped, x/tweets/list left out (5 posts signed out, no next page)
      (D4)
- [x] 2.3 Leaf categories `real-estate`, `classifieds`, `pinterest`,
      `stackoverflow`
- [x] 2.4 `ids.lock.json`: the 53 lobstr ids

## 3. Tests

- [x] 3.1 Shared chains recorded through lobstr.io + a recorded 402 (D5)
- [x] 3.2 `provider.test.ts`: every endpoint settles a page at the claim
      with `cost` and `balance` stripped, sends its own operation and the
      caller's options, bills an empty page zero; claim vs card mismatch;
      error digests; schema gates; one live test gated on the key
- [x] 3.3 Live run on 2026-12-08, `engine:run` against api.lobstr.io with
      a test account: 52 of 53 endpoints answered and settled at the
      claim, the 5 dearest searches on an empty page (billed zero);
      yelp/businesses/search answered 503 `site_challenge` that day (not
      charged)

## 4. Follow-ups

- [ ] 4.1 Passthrough output schemas from each contract's `record`
- [ ] 4.2 Live verification with the platform's own lobstr.io key
