# Tasks: add-connector-hydrafetch

## 1. Provider

- [x] 1.1 provider.ts: header auth, baseUrl, timeouts, the 202 job lifecycle, credit pool, consolidate (claim `data.usage.creditsUsed`, strip `data.usage`), fromError
- [x] 1.2 schema/common.ts: page URL, country, domain list, maxAge, location, read options

## 2. Endpoints (9)

- [x] 2.1 Page reads: `markdown`, `scrape` (binding narrows formats to the flat-priced ones)
- [x] 2.2 Search: `search`, `news`, `map`, free when nothing is found
- [x] 2.3 Media and identity: `screenshot`, `brand`, `styleguide`
- [x] 2.4 Jobs: `index/jobs/search`, per block of ten, `limit` required

## 3. Fixtures and tests

- [x] 3.1 Live recordings for every endpoint plus the unresolved brand, the empty job search and a real 400; balance replaced by a placeholder
- [x] 3.2 Synthetic empty search, news and map, unreadable styleguide, blocked page
- [x] 3.3 Tests: happy, empty or unresolved and provider error per endpoint, plus the job lifecycle, the scrape format binding and the styleguide selector (25 tests)

## 4. Verify

- [x] 4.1 fmt · lint · check · ids:check · version:check · connector tests · fixture-size and compiler tests
