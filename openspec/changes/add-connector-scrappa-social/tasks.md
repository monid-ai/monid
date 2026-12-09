# Tasks: add-connector-scrappa-social

## 1. Drill the vendor surface

- [x] 1.1 Read the OpenAPI (`https://scrappa.co/api/docs/openapi.json`,
      2026-12-09) for TikTok, Instagram, X, Facebook, the Ad Library,
      Reddit, Threads, Bluesky, LinkedIn, the web scraper, Pinterest,
      Telegram, Twitch
- [x] 1.2 Probe about 50 candidates live with the dedicated key; keep the
      ones that answer real, non-empty data
- [x] 1.3 Drop what fails (X search 503, `linkedin/post` 503, Twitch free
      when offline) and everything built on Google web search
- [x] 1.4 Check each `docsUrl` answers 200

## 2. Endpoints

- [x] 2.1 Generate every `schema/inputs.ts` from the OpenAPI, then review
- [x] 2.2 Write `endpoint.ts` with product-style `meta.description` and
      `notes`
- [x] 2.3 `web-scraper/crawl`: JSON body, `PER_UNIT·PAGE` card
- [x] 2.4 Record one happy fixture per endpoint with `deno task record`
- [x] 2.5 Scrub third-party identities, mask mentions and e-mail addresses,
      keep public brands and public figures
- [x] 2.6 `endpoint.test.ts` per endpoint: replay, provider-error replay, schema gate
      with its near-twin, and a gated live test that asserts the usage shape
- [x] 2.7 Provider text and categories; the `social-media` leaf
- [x] 2.8 Rate table (42 rows, crawl at 2), id count 80, crawl estimate
      test, `test-inputs.json`, `ids.lock.json`

## 3. Gates

- [x] 3.1 `deno task check`, `deno task lint`, `deno fmt --check`
- [x] 3.2 `deno task compiler:compile` twice, byte-identical;
      `deno task version:check`
- [x] 3.3 `deno test -A connectors/scrappa/`
- [x] 3.4 `deno task test:live connectors/scrappa/` against the dedicated
      account
- [x] 3.5 CI on the fork (a fork-internal draft PR against the fork's own
      base)

## 4. Follow-ups

- [ ] 4.1 Part 3: travel, e-commerce, real estate, finance and reviews
- [ ] 4.2 Hosted side (monid-services): broker rate card rows, as in part 1
