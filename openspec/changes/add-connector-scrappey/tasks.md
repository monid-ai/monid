# Tasks: add-connector-scrappey

## 1. Provider + schemas

- [x] 1.1 provider.ts: `?key=` inject, base URL, 300 s / 310 s timeouts, one
      `default` pool ("Scrappey credits"), the provider-level `start` relay
      that synthesizes statuses for in-band failures, and `fromError` for
      JSON and plain-text failures
- [x] 1.2 schema/common.ts: strict fragments mirrored from
      docs.scrappey.com (target, proxy, browser, outputs, extraction), with
      no `session`

## 2. Endpoints (4)

- [x] 2.1 request: all request commands, browser or HTTP, relayed verbatim;
      browser / HTTP / surcharge lines; autoparse in the estimate
- [x] 2.2 markdown: pins cmd, markdown and filter; `{url, markdown}`,
      plus `statusCode` when Scrappey sends one
- [x] 2.3 screenshot: pins screenshot, upload and filter; the link, with
      base64 only as a fallback
- [x] 2.4 http: pins `requestType: "request"`; flat 0.1

## 3. Fixtures + tests

- [x] 3.1 15 shared chains. Recorded live (2026-12-15): browser, Markdown,
      screenshot and HTTP successes, CSS selector with no match (500
      CODE-0027), unknown cmd (plain-text 400). Synthetic: captcha,
      autoparse, screenshot without upload, blocked, invalid params,
      unverified, webhook acknowledgement, overloaded (503), invalid key
- [x] 3.2 provider.test.ts: catalog and ids, the exact wire (key in the
      query, no auth header, pinned fields), billing and estimates, output
      projections, every failure across all four endpoints, schema gates,
      and live tests gated on `SCRAPPEY_API_KEY`
- [x] 3.3 Live tests pass against the real API (HTTP GET, Markdown)
- [ ] 3.4 Record the remaining synthetic chains when the cases can be
      produced, with the key replaced by `test-key` in each recorded url

## 4. Wiring + docs

- [x] 4.1 ids.lock.json: the four new ids
- [x] 4.2 OpenSpec proposal / spec / tasks
