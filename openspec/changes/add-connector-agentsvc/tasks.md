# Tasks: add-connector-agentsvc

## 1. Provider + schemas

- [x] 1.1 provider.ts: bearer auth, baseUrl, 30 s timeouts, `default` pool in
      US dollars, placeholder PER_CALL, envelope unwrap in `fromResponse`
- [x] 1.2 schema/inputs.ts per endpoint, strict, vendor bounds mirrored

## 2. Endpoints (7)

- [x] 2.1 web-scrape, web-search, news-search, crypto-news
- [x] 2.2 email-verify, domain-check, sanctions-screen
- [x] 2.3 categories.ts: add `email-verification`, `domain-data`

## 3. Fixtures + tests

- [x] 3.1 Recorded 402 (malformed credit token) on web-scrape
- [x] 3.2 Happy fixtures recorded with `deno task record` against the paid API (credit token), one per endpoint
- [x] 3.3 Tests: price and wire form per endpoint, unwrap, input gates,
      402 as data, live gated on AGENTSVC_API_KEY
- [x] 3.4 Paid envelope confirmed: `success`, `data`, `payment`, `request_id`, `generated_at`

## 4. Wiring + docs

- [x] 4.1 `deno task ids:check --update`, commit `connectors/ids.lock.json`
- [x] 4.2 OpenSpec proposal / spec / tasks
- [x] 4.3 Verify: fmt, lint, check, ids:check, version:check, test
