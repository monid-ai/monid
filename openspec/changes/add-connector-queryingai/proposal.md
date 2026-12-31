# Proposal: add-connector-queryingai

## Why

[querying.ai](https://querying.ai) provides a single Bearer-authenticated API
covering five high-demand agent verticals:

1. **Consumer AI Answer Engines (8)** — ChatGPT, Perplexity, Gemini, Google AI
   Overviews, Google AI Mode, Microsoft Copilot, Bing AI Mode and Meta AI,
   returning what real consumer users see (answer text, cited sources,
   entities, shopping cards, places and optional brand/competitor visibility
   analysis).
2. **SERP, Web Search & Multi-URL Scrape (5)** — Google Search (1–50 pages),
   Google News, Google Places/Maps, agentic Web Search (`standard` / `pro`),
   and synchronous multi-URL Web/PDF Scrape (1–100 URLs, Exa contents shape).
3. **E-Commerce (3)** — Amazon US Search, Amazon US Product Details, and
   Google Shopping US Search.
4. **Social (2)** — YouTube Transcript and Reddit Search.
5. **Public Ad Libraries (2)** — Meta Ad Library Search and Google Ads
   Transparency Center Search.

Every completed task response reports its exact settled charge in
`credits.creditsCharged`, failed tasks settle at 0 credits, and all 19
task-backed endpoints share one hybrid sync-with-async-fallback protocol —
requiring no engine or compiler changes.

## What Changes

- **`connectors/queryingai/provider.ts`** — provider `queryingai` against
  `https://api.querying.ai/v1` with `presets.auth.bearer()`, credit pool
  `default` ("querying.ai credits"), provider-level `usage.consolidate`
  (plucks `$.credits` and claims `creditsCharged`; falls back to derived fold
  on `/v1/scrape` where no receipt is returned), and provider-level
  `output.fromError` normalizing HTTP error envelopes, in-body task `FAILED`
  envelopes, and `/v1/scrape` `{ requestId, error, tag }` errors.
- **20 endpoints under `connectors/queryingai/endpoints/`**:
  - `queryingai#answers/chatgpt`
  - `queryingai#answers/perplexity`
  - `queryingai#answers/gemini`
  - `queryingai#answers/google-ai-overviews`
  - `queryingai#answers/google-ai-mode`
  - `queryingai#answers/bing-copilot`
  - `queryingai#answers/bing-ai-mode`
  - `queryingai#answers/meta-ai`
  - `queryingai#serp/google/search`
  - `queryingai#serp/google/news`
  - `queryingai#serp/google/places`
  - `queryingai#search`
  - `queryingai#scrape`
  - `queryingai#commerce/amazon/search`
  - `queryingai#commerce/amazon/product`
  - `queryingai#commerce/google-shopping/search`
  - `queryingai#social/youtube/transcript`
  - `queryingai#social/reddit/search`
  - `queryingai#ads/meta-ad-library/search`
  - `queryingai#ads/google-ads-transparency/search`
- **One interned hybrid lifecycle.** The 19 task-backed endpoints share
  byte-identical `lifecycle.start`/`poll` fns (interned to one fnTable entry
  per phase) that complete immediately on `200 COMPLETED`, synthesize `500`
  (zero-billed) on `task.status === "FAILED"`, and poll
  `GET <origin>/v1/async/task/{id}` on `202` / in-progress tasks with
  transient `408`/`429`/`5xx` resilience. `queryingai#scrape` carries no
  lifecycle and runs synchronously.
- **Tenant isolation.** Shared-key cross-task and account-scoped controls
  (`continueFrom`, `select`, `idempotencyKey`, `webhook`, `priority`, `tag`)
  are excluded from endpoint inputs.
- **Fixtures & tests.** 8 provider-level shared synthetic fixtures and a
  comprehensive `provider.test.ts` covering fn-interning provenance, receipt
  consolidation, error normalization, hybrid sync/async lifecycle, all 20
  rate cards (`estimateEndpoint` + `runEndpoint`), input validation gates,
  and a gated `liveSkip("queryingai")` smoke test.
- **`connectors/ids.lock.json`** updated via `deno task ids:check --update`.

## Capabilities

- `queryingai-connector`.

## Non-goals

- Remaining querying.ai surfaces (regional AI engines such as Naver/Qwen/
  Doubao/Baidu, additional commerce stores such as Walmart/Target/eBay,
  additional social platforms such as TikTok/Instagram/X/LinkedIn, LinkedIn/
  TikTok Ad Libraries, batch endpoints, monitors and sub-account management)
  are deferred to follow-up PRs.
- No new category leaves (`ai-search`, `geo`, `seo`, `web-search`,
  `news-search`, `maps`, `web-scraping`, `web-extraction`, `amazon`,
  `google-shopping`, `youtube`, `reddit`, `facebook` already exist).
- No engine or schema contract changes (`ENGINE_VERSION` unchanged).

## Impact

New connector tree under `connectors/queryingai/`, lockfile entries in
`connectors/ids.lock.json`, and this OpenSpec change record. Zero changes to
`engine/`, `shared/`, or `scripts/`.
