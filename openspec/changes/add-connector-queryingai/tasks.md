# Tasks: add-connector-queryingai

## 1. API contract audit

- [x] 1.1 Verify all 20 product routes, input bounds, defaults and exclusions
      against querying.ai's public admission & capabilities contract
- [x] 1.2 Verify per-engine credit schedules and add-ons (followUps,
      state/location, charged include.html engines, include.analysis,
      include.resolvedPlaces, GOOGLE_SERP sync live gotoMode 2x multiplier,
      WEB_SEARCH standard/pro, WEB_SCRAPE per-URL, Ad Library 30/5 batching)
- [x] 1.3 Exclude shared-key cross-tenant controls (`continueFrom`, `select`,
      `idempotencyKey`, `webhook`, `priority`, `tag`)

## 2. Provider & shared schemas

- [x] 2.1 `provider.ts`: bearer auth, `/v1` baseUrl, `querying.ai credits`
      pool, receipt-plucking `usage.consolidate`, unified `output.fromError`
- [x] 2.2 `schema/common.ts`: shared Zod mirrors (`zPrompt`, `zQuery`,
      `zCountry`, `zState`, `zLocation`, `zHl`, `zUule`, `zGoogleGotoMode`,
      `brandAnalysisFields`, `zDateDay`)
- [x] 2.3 `schema/lifecycle.ts`: shared hybrid sync-with-async-fallback
      `taskStart`/`taskPoll` (interned to one fnTable entry per phase)

## 3. Endpoints (20)

- [x] 3.1 AI Answer Engines (8): `answers/chatgpt`, `answers/perplexity`,
      `answers/gemini`, `answers/google-ai-overviews`,
      `answers/google-ai-mode`, `answers/bing-copilot`,
      `answers/bing-ai-mode`, `answers/meta-ai`
- [x] 3.2 SERP, Web Search & Scrape (5): `serp/google/search`,
      `serp/google/news`, `serp/google/places`, `search`, `scrape`
- [x] 3.3 Commerce (3): `commerce/amazon/search`, `commerce/amazon/product`,
      `commerce/google-shopping/search`
- [x] 3.4 Social (2): `social/youtube/transcript`, `social/reddit/search`
- [x] 3.5 Ad Libraries (2): `ads/meta-ad-library/search`,
      `ads/google-ads-transparency/search`

## 4. Fixtures, tests & CI gates

- [x] 4.1 Provider-level shared synthetic fixtures under
      `connectors/queryingai/fixtures/`
- [x] 4.2 `provider.test.ts`: bundle provenance, billing/plucking/mismatch,
      error normalization, hybrid sync/async lifecycle, all 20 rate cards,
      input gates and `liveSkip("queryingai")` live test
- [x] 4.3 Update `connectors/ids.lock.json` via `deno task ids:check --update`
- [x] 4.4 Pass `deno fmt --check`, `deno lint`, `deno task check`,
      `deno task ids:check`, `deno task version:check`,
      `deno task compiler:compile`, `deno task test`, and >=80% connector fn
      statement coverage
