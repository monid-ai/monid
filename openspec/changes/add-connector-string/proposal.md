# Proposal: add-connector-string

## Why

String Web Access is our own web-access API: search the web, fetch any URL,
work a page in a real browser or send a URL a request, all returned as
clean, LLM-ready content. Four JSON endpoints on one host, one bearer key,
no new engine capability — search settles a flat per-page rate, fetch,
interact and request settle one of the output-determined rates read off a
response header. Listing it here reaches
every Monid-integrated agent.

## What Changes

- **connectors/string** — 4 endpoints against
  `https://request.usestring.ai/v1`, bearer auth, laid out the way String's
  own MCP tools are (docs.usestring.ai/mcp/v3 and mcp/tools): each endpoint
  does one kind of thing, so what a call can change is plain from which
  endpoint it is.
  - `string#search` (`POST /search`, reads only): `COMPOSITE` of two
    `PER_UNIT`·`PAGE` lines at the Growth-tier search rate ($0.0007):
    `search`, one per results page that answered, and `ai_overview`, one
    when `aiOverview: true` fills the overview Google streams in. Without
    `searchCount` (1-300), always 1 page; with it, Google pages further
    results (up to 36) to collect enough, and the estimate holds that 36-page
    cap. Evidence reads `paging.pages` when present, else 1, and settles
    0 for a search that comes back with nothing (Google reports no match,
    or no results and no other part of the page), as Monid absorbs a run
    that returns no results. The binding offers `engine` `google`
    (default) and `google_ai_mode`, the engines String's `/v3` search tool
    offers; the mirror keeps the vendor's full list.
  - `string#fetch` (`POST /fetch` with a GET, reads only): Markdown by
    default, `solveCaptcha` false unless the caller sets it, and no method,
    body, browser actions or screenshots on the input. `COMPOSITE` of five
    `PER_UNIT`·`RESULT` lines (`request_standard`, `request_premium`,
    `browser_standard`, `browser_premium`, and `search` for a Google results
    URL answered through Search), each the Growth-tier rate for that billed
    type ($0.00016–$0.00325). The billed type is OUTPUT-determined — named by
    the response header `x-billed-request-type`, not knowable from the
    request alone (the proxy class is picked per destination). `jsonSchema`
    extraction is not exposed: its surcharge scales with page/schema size
    with no published flat rate.
  - `string#interact` (`POST /fetch` with `actions`): String's
    `web_access_interact` MCP tool, with its four fields — `url`, 1 to 50
    browser steps (every action type but `screenshot`), `format`
    (`markdown`, the default, or `json` for the page's HTML) and
    `countryCode`. Declares `endpoint: "/interact"`, since it binds the
    same native path as `string#fetch`. `COMPOSITE` of the two
    browser-based lines: steps always run in a browser, and a call is
    billed once however long its steps run, at the line
    `x-billed-request-type` names. A failed step is still a billed 200
    carrying `error` and `failedActionIndex`. Its steps can submit a form,
    so it can change data on another site.
  - `string#request` (`POST /fetch` with a POST, PUT or PATCH and a body):
    sends data to another site, kept apart from `string#fetch` as `/v3`
    keeps them. Declares `endpoint: "/request"`,
    since it binds the same native path as `string#fetch`. JSON envelope by
    default, `solveCaptcha` false unless set. `COMPOSITE` of the two
    request-based lines only: a request with a body is never sent on a
    browser path.
- **A response header reaches `usage.evidence` via lifecycle state, not the
  declarative path.** The declarative `usage.evidence` envelope carries
  `input`/`output`/`lifecycle.state` — no response headers. `fetch`,
  `interact` and `request` use a single-tick `lifecycle.start` (no `poll`: `/fetch` is
  synchronous, no job id) that reads `x-billed-request-type` off the raw
  response and stashes it on `state.data.billedRequestType`, the documented
  billing-signal channel for a settled value read off
  `lifecycle?.state.data`. `evidence` settles the one matching line of the
  doc's own model, and settles zero when the header is absent or names a line
  the doc does not have. Both fns are byte-identical across the three
  endpoints, so each interns to one fnTable entry.
- **`shared/testing/fixtures.ts`** — `RECORDED_RES_HEADERS` gains
  `x-billed-request-type`, the one addition needed for a fixture to
  record/replay the header `fetch`'s and `request`'s billing depends on.
  Allowlisted, not a credential, no other connector's behavior changes.
- Fixtures are synthetic (`synthetic-` prefix), provider-level shared chains
  built from String's own published example responses.

## Capabilities

- `string-connector`.

## Non-goals

- `/v3`'s sitemap tools (quote, start, status) — a later change. A crawl is
  priced per page at the rate in its own quote, and no flat per-page rate is
  published to pin a rate card to.
- The rest of String's `/fetch` surface: screenshots, XHR and iframe
  capture, `waitUntil`, `requireWSS`, Markdown tuning and
  `ignoreCertificateErrors` — none of them is on String's MCP tools.
- Pricing String's plan tiers as separate credit pools. String bills in
  plan-tier USD with no vendor "credits" abstraction and no settle-time
  cost receipt on the response, so every endpoint quotes the Growth tier as
  a fixed rate rather than modeling tier selection.
- `jsonSchema` structured-extraction pricing on `fetch` — no published flat
  rate to model; left unexposed rather than guessed.

## Impact

New connector tree, including its own connector-local `search` input schema
and the provider-shared `/fetch` mirror; no new `Unit`, preset, or hook, and
no shared schema contract change — `ENGINE_VERSION` and `config.yml`'s
`doc_format_since` are untouched. One test-infra change:
`RECORDED_RES_HEADERS` widens by one entry.
