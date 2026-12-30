# Proposal: add-connector-hydrafetch

## Why

Hydrafetch (hydrafetch.com) is a web data API for agents: any URL as clean Markdown, web and news search, site maps, screenshots, company brands and design systems, and open jobs read from company career sites. Every endpoint ported here is one synchronous JSON call with `X-API-Key` auth and a `{ data }` envelope, errors are non-2xx `{ success: false, error: { code, message } }`, and nothing a failed, blocked or empty result returns is charged. Nothing about it needs a new engine capability.

## What Changes

- **connectors/hydrafetch**: 9 endpoints on `https://api.hydrafetch.com/v1/web`, inheriting the provider's header auth, a provider-level lifecycle that polls a 202 job to completion (Hydrafetch answers inline for 90 s, then hands back a job that still charges when it finishes), one `default` credit pool, a `usage.consolidate` that claims `data.usage.creditsUsed` where the response carries it and strips the whole `usage` block (it holds the workspace balance), and a `fromError` that digests the error envelope.
  - `markdown`, `scrape`: PER_UNIT·PAGE at 1 credit, evidence = the response's own `creditsUsed` (0 or 1). The `scrape` mirror carries every vendor format; its binding offers only the ones the page credit covers (markdown, html, rawHtml, links, structured).
  - `search`, `news`, `map`: PER_UNIT·RESULT at 1 credit, evidence 1 when the result list is non-empty and 0 otherwise, matching the vendor's rule that a search, news search or map that finds nothing costs 0. Result pages are read with `markdown`, so `scrapeResults` is not offered.
  - `screenshot`: PER_CALL at 5 credits; a capture that fails is a non-2xx error.
  - `brand`: PER_UNIT·RESULT at 5 credits, evidence 1 when the record has a name, an asset or a colour. An unresolved domain answers 200 with every field empty and costs 0.
  - `styleguide`: PER_UNIT·RESULT at 10 credits, evidence 1 unless `data` is null. Takes `domain` or `url`: a union of `.required` arms requires one.
  - `index/jobs/search`: PER_UNIT·RESULT `every: 10` at 1 credit, evidence = jobs returned, `limit` required at the binding (max 100) as the estimate's basis. The vendor bills 1 credit per 10 jobs, rounded up, and none for no jobs.
- Fixtures recorded live on 2026-12-19 for every endpoint (happy paths, an unresolved brand, an empty job search and a real 400), with the workspace balance replaced by a placeholder; synthetic fixtures for the empty search, news and map, an unreadable styleguide, a blocked page (422) and the job chains (a slow page that completes after a 503 status read, one that fails, a slow brand). The page fixtures are provider-level chains shared by markdown and scrape.

## Capabilities

- `hydrafetch-connector`.

## Non-goals

- Crawl, batch, extract, monitors and the summary and json scrape formats are not ported here. Crawl and batch are async jobs and extract and the LLM formats carry variable charges; they can follow once this lands.
- No new category leaves: `web-scraping`, `web-search`, `news-search`, `web-extraction`, `company-enrichment` and `jobs` already exist.
- No dollar conversion in the doc: the pool is Hydrafetch credits and the conversion stays the broker card's job.

## Impact

New connector tree and its nine ids in `connectors/ids.lock.json`; no schema or engine contract changes (`ENGINE_VERSION` unchanged, no new `Unit`, no new preset).
