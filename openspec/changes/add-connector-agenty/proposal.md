# Proposal: add-connector-agenty

## Why

Agenty (agenty.com) is a web scraping and browser rendering API for agents
(issue #398): load a public page in a real browser and return clean
Markdown, the rendered HTML, its links, or named fields by CSS selector;
expand a site's sitemaps; trace redirects; collect published email
addresses. One Bearer key, one pool of page credits at a fixed
per-request rate. It fills the `web-scraping` leaf with a low-cost,
browser-first option.

## What Changes

- **connectors/agenty** — 7 synchronous endpoints on
  `POST https://api.agenty.ai/v1/<path>`: `markdown`, `content`, `links`,
  `scrape`, `sitemap`, `redirects`, `emails`; all sharing the provider's
  Bearer auth, base URL, timeouts (90s), credit pool, and
  `output.fromError`.
- **The pool is Agenty page credits at the published rate card**
  (agenty.com/pricing, 2026-12-16): 1 credit for a plain fetch, 5 for a
  browser render, 1 per requested URL for emails. Failed (non-2xx) requests are not
  charged.
- **No `usage.consolidate`**: the vendor reports the charge in the
  `X-Credits-Charged` response header only, never in the body, so the
  derived fold is the settle.
- **`scrape` bills by input**: COMPOSITE `page` (1) + `browser_render`
  (4, PER_UNIT·PAGE), counted 0 only when `render: false` and no `proxy`
  (a proxy always loads the page in the browser). `fields` is required at
  the binding.
- **`emails` bills per requested URL** (PER_UNIT·PAGE, 1 to 10 URLs): the
  vendor charges every URL of a successful request, failed pages included.
- **Read-only navigation**: the browser endpoints take `url`, `waitFor`,
  `goToOptions`, `userAgent`, `viewport`, and `proxy`. The REST API's
  request-signing options (cookies, HTTP auth, extra headers, injected
  scripts, mocked responses) are left out: the connector reads public
  pages.
- **Synthetic fixtures**: shapes from the vendor's own API source
  (2026-12-16), provider-level and bound with `{{request.url}}`.

## Capabilities

- `agenty-connector`.

## Non-goals

- **No `extract`** (AI extraction): kept out of this listing at the
  vendor's request.
- **No `screenshot` / `pdf`**: binary responses by default; a follow-up can
  bind `responseType: "url"`.
- **No raw-`html` input** on the browser endpoints: the vendor also renders
  caller-supplied HTML, but this connector fetches pages; `url` is the
  target.
- **No `selectors` shorthand on `scrape`**: `fields` expresses the same
  TEXT reads.
- **No agents / jobs / datasets**: Agenty's scheduled scraping agents and
  marketplace datasets are stateful surfaces for a later change.
- **No live recordings.** Replace the `synthetic-*` fixtures with
  `deno task record` output once a key is configured (tasks 6.1).

## Impact

New connector tree plus seven `connectors/ids.lock.json` entries.
Connector-only: no engine bump, no new `Unit` (`PAGE` exists), no new
preset, no hook-ABI change, no new category leaf (`web-scraping`,
`web-extraction` exist).
