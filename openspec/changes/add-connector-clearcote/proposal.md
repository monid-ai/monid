# Proposal: add-connector-clearcote

## Why

ClearCote (clearcotelabs.com) runs browser tasks for agents: a task in plain
words, a page to start on and an optional JSON Schema go in; a browser agent
(Clearcote Jet, open source) works through the page step by step in a
hosted anti-detect Chromium with a residential proxy and returns the data,
checked against the schema, plus the final page as Markdown and every step
it took. That is a tool an agent on Monid can call with one request, and the
catalog's web-scraping category has no browser agent that takes a schema and
reports its steps.

## What Changes

- **connectors/clearcote**: one endpoint, `clearcote#runs`
  (`POST https://www.clearcotelabs.com/api/v1/runs`).
- **Auth**: `presets.auth.bearer()` (`Authorization: Bearer cc_live_…`).
- **Job protocol** (the firecrawl#agent posture): `start` creates the run
  (201 `{id: "bs_…", status: "queued"}`), `poll` reads
  `GET /runs/<id>` every 5 s until the status is no longer `queued`,
  `running` or `waiting_for_human`, and `stop` sends `DELETE /runs/<id>`. A
  429 or 5xx on the status LOOKUP keeps the run RUNNING with a 15 s back-off:
  the run itself goes on, and keeps costing. Timeouts: 30 s per request,
  21 min per run (at most 900 s of run after up to 300 s in the queue).
- **Billing**: ClearCote charges a run for its browser traffic (EUR 1/GB)
  and its agent's model tokens, whatever the agent concluded, and reports
  the total as `costEur.total` on the ended run. The connector bills exactly
  that:
  - the pool is `default` ("ClearCote micro-euros", EUR 0.000001), so runs
    of a few hundredths of a cent stay whole numbers and every fold is exact;
  - PER_UNIT CREDIT, amount 1: the evidence is `costEur.total` in
    micro-euros, and the provider `consolidate` claims the same number, so
    the two agree by construction (no published per-run formula to check
    against);
  - the estimate is the ceiling: `maxGb` (REQUIRED, 0.001 to 1) at EUR 1/GB
    plus EUR 0.0005 a step up to `maxSteps` (default 40).
- **Ended runs**: `succeeded`, or any ended run that cost something, is a
  200 with the run (a `failed` run whose agent stopped with `blocked`,
  `needs_input` or `budget`, or whose output missed the schema, was paid
  for and its steps and page come back; the caller reads `status` and
  `result.status`). An ended run that cost nothing is a synthesized error
  with `providerHttpStatus` 200 and zero usage: `expired` (no browser in
  five minutes) → 504, anything else (a browser that never started) → 502.
- **Output**: the run without its `session` bookkeeping (worker, traffic,
  recording) and without the agent's token counts: `id, status, task, url,
  createdAt, startedAt, endedAt, endReason, result {status, detail, url,
  title, output, outputError, markdown, steps, elapsedMs}, costEur`.
- **Errors**: JSON `{error, code?, retryAfterSec?}` becomes
  `{message, code?, retryAfterSec?, raw}`.
- **Inputs**: a strict mirror of /docs/runs and /docs/cloud: `task`, `url`,
  `schema`, `maxGb`, `maxSteps`, `timeoutSec` (≤ 900), `country`, `state`,
  `city`, `platform`, `brand`, `locale`, `timezone`, `adblock`, `humanize`,
  `solveCheckboxes`, `solveSliders`, `solvePressHold`.

## Capabilities

- `clearcote-connector` (new).

## Non-goals

Every caller of the gateway shares one ClearCote key, so these are refused
by the strict schema:

- **`profile`**: named profiles keep cookies and storage between runs,
  scoped to the key; a caller-chosen name could load another caller's
  signed-in state.
- **`secrets` and a custom `proxy`**: passwords, TOTP seeds and proxy
  credentials would pass through the gateway.
- **`handoff`**: it pauses a run for a person to take the browser over via a
  link, which no gateway caller can act on.
- **`record`, `worker`, `version`, `keepAlive`**: account and fleet controls.
- **The hosted CDP browsers (`/api/v1/browsers`)**: they return a WebSocket
  for Playwright or Puppeteer, which an HTTP caller cannot drive.

## Impact

- New: `connectors/clearcote/` (provider, one endpoint, 9 fixtures, tests).
- `connectors/ids.lock.json`: `clearcote#runs`.
- No engine, compiler or shared changes.
- Deployment: the ClearCote account behind the gateway needs a balance, and
  its concurrency limit (5 browsers by default) raised to match the traffic
  Monid expects.
