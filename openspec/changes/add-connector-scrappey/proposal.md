# Proposal: add-connector-scrappey

## Why

Scrappey (scrappey.com) is a pay-per-success web data API: it fetches any
URL through a real browser (JavaScript rendering, residential proxies,
cookies, scripted browser actions, captcha solving), or as a direct HTTP
request with a browser fingerprint at a tenth of the price. It returns the
page as HTML, text, Markdown, a screenshot, a PDF, or AI-extracted JSON.
Failed requests are never charged, which suits agents: a blocked page costs
nothing to retry.

The catalog's `web-scraping` leaf has Firecrawl, MrScraper, Context.dev and
TinyFish. Scrappey adds a cheap direct-HTTP tier (0.1 credit) and a full
request surface: any method, a request body, browser actions, and the proxy
country.

## What Changes

- **connectors/scrappey**: 4 endpoints on one vendor route,
  `POST https://publisher.scrappey.com/api/v1?key=<key>`, with the verb in
  the body's `cmd`. The path is shared, so each endpoint declares its public
  `endpoint` (design D22):
  - `scrappey#request`: the full request (`request.get|post|put|patch|
    delete`, browser or HTTP), relayed verbatim.
  - `scrappey#markdown`: `request.get` with `markdown: true` and a
    server-side `filter`. Returns `{url, markdown}`, plus
    `statusCode` when Scrappey sends one.
  - `scrappey#screenshot`: `request.get` with `screenshot` and
    `screenshotUpload`. Returns `{url, screenshotUrl}` (and `statusCode` when sent), plus
    `screenshot` (base64) only when the upload failed.
  - `scrappey#http`: `requestType: "request"` pinned, relayed verbatim.
- **Auth**: the key is sent as the `key` query parameter, the only place the
  vendor reads it. No preset does this (`presets.auth.query` was removed for
  lack of a user), so the inject is written inline, as Opoint does.
- **In-band failures**: Scrappey answers a failed scrape with HTTP 200 and
  `{data: "error", error: "...: CODE-XXXX", billed: false}`. A
  provider-level `lifecycle.start` relays the exchange and synthesizes a
  status (CODE-0001 → 503, CODE-0064 → 504, CODE-0029 → 429,
  CODE-0058/0067 → 400, CODE-0027 → 422, anything else → 502). It keeps
  `providerHttpStatus: 200` (the Opoint / DataForSEO posture), so the engine
  zero-bills exactly what Scrappey does not charge. A 200 with
  `solution.verified: false`, or with no verdict at all (a webhook
  acknowledgement), is a failure too.
- **Errors**: `output.fromError` returns `{message, code?, info?, raw}` for
  the JSON envelope, and keeps the plain-text pre-flight refusals (bad key,
  no balance) as the message.
- **Billing**: one pool, `default` ("Scrappey credits"). Scrappey charges
  1 credit for a browser request, 0.1 for a direct HTTP request, and adds
  `solution.additionalCost` for AI autoparse (+5, or +1 with model
  `deepseek`) and for solved captchas (+0.6 to +2). No response carries the
  total, so there is no `consolidate`. Each endpoint counts its base from
  `solution.type` and the surcharge as `additionalCost × 10` on a line of
  0.1 credit, so a 0.6 captcha folds exactly under whole-unit rounding.
  Autoparse is the one input-gated surcharge, and the `#request` estimate
  counts it (D29). Captchas depend on the output, so the estimate promises 0
  for them.
- **Inputs**: strict mirrors of docs.scrappey.com, built from shared
  fragments in `connectors/scrappey/schema/common.ts`. They have
  optionality only and no `.default()` (D25).
- Fixtures: 15 shared chains under `connectors/scrappey/fixtures/`. Six
  were recorded live on 2026-12-15: browser, Markdown, screenshot and HTTP
  successes, a selector that matched nothing, and an unknown `cmd`. Nine
  are `synthetic-` for cases that cannot be produced on demand (captcha and
  autoparse surcharges, a blocked page, an overload, an unverified 200, a
  webhook acknowledgement, a bad key). Each endpoint has its own `endpoint.test.ts` with a live
  test (about 3.1 credits in all), run only with `SCRAPPEY_API_KEY` set;
  all four pass.
- **Observed live, unlike the docs**: a browser `solution` carries no
  `statusCode` (an HTTP one does), so `#markdown` and `#screenshot` return
  it only when present. Some failures arrive as real non-2xx with the same
  JSON envelope (CODE-0027 came back as HTTP 500), and an unknown `cmd` is a
  plain-text 400. Both paths settle with zero usage.

## Capabilities

- `scrappey-connector`.

## Non-goals

- **`session` and the `sessions.*` commands.** Scrappey scopes sessions to
  the API key, and on a hosted gateway every caller shares one key. A
  caller-chosen session id could then reach another caller's browser state
  (cookies, local storage). The strict schemas reject `session`, so every
  request runs in a fresh session. Multi-step work still fits in one request
  through `browserActions` (`goto`, `click`, `type`, ...) and `pageUrl`. A
  later change could add sessions as an owned resource (the saperly model).
- `websocket.create`, `request.publish`, the task and profile routes, and
  `GET /api/v1/balance` (it describes the platform's account).
- Engine-specific knobs (`hq`, `cc`, `build`, `ccConfig`, `hqConfig`) and
  the legacy `*Bypass` aliases.
- A rate limit on the caller. A connector cannot declare one; Scrappey
  queues beyond the account's concurrency.

## Impact

A new connector tree plus four lines in `connectors/ids.lock.json`. No
schema or engine contract change: `ENGINE_VERSION` is unchanged, and there
is no new `Unit`, preset, hook or category leaf (`web-scraping` exists).

Two deployment notes for the hosted side:

1. The Scrappey account behind the platform key must have **no webhook URL
   configured**. If it does, `/api/v1` answers `{status: "OK", webhook_id}`
   and posts the result elsewhere (settled here as a 502).
2. **`deno task record` would write the real key into the fixture.** The recorder
   keeps request URLs verbatim, and this vendor's key is in the URL. Replace
   it with `test-key` before committing a recorded fixture.
