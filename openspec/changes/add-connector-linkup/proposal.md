# Proposal: add-connector-linkup

## Why

[Linkup](https://www.linkup.so) is a web search API for AI agents:
`/search` at four depths (`flash`, `fast`, `standard`, `deep`) that returns
pages, a sourced answer, or schema-shaped JSON; `/fetch`, which turns one
public URL (HTML or PDF) into clean markdown; and `/research`, an agent that
writes a cited report as an asynchronous task. Each call has a flat, published
USD price, so the connector needs no new engine capability.

## What Changes

- **connectors/linkup**: provider (`presets.auth.bearer()` on
  `https://api.linkup.so/v1`) + 3 endpoints that match the provider Monid
  runs in production: `search` (`POST /search`, "Search"), `fetch`
  (`POST /fetch`, "Fetch") and `research` (`POST /research`, "Research").
- **The def is Linkup's rate card**
  (https://docs.linkup.so/pages/documentation/platform/pricing, captured
  2026-12-23). The pool is US dollars (Linkup prices in USD), pinned and
  re-audited on repricing, the exa posture. Each endpoint is a COMPOSITE
  with one PER_UNIT line per published price cell, and estimate and
  evidence count exactly one of them from the request (the kling pattern):
  - `search`: `search` $0.005 (flash/fast/standard, `searchResults`),
    `answer` $0.006 (flash/fast/standard, `sourcedAnswer`/`structured`),
    `deep_search` $0.05, `deep_answer` $0.055.
  - `fetch`: `standard` $0.001, `standard_render_js` $0.005, `pro` $0.005,
    `pro_render_js` $0.01, plus `structured_output` $0.001 when `schema`
    is set.
  - `research`: `research_s` $0.25, `research_m` $0.50, `research_l` $1.50,
    `research_xl` $2.50, by `reasoningDepth`.
  Responses carry no usage meter, so there is no `consolidate`: the derived
  fold is the bill, and it equals the hold.
- **The caller pays when Linkup charges.** Linkup charges a search that
  finds nothing, a page that comes back nearly empty and a research task that
  finds nothing (measured 2026-12-24), so all three bill. An error is free,
  a page that is a 404 included.
- **One `lifecycle.start` on the provider for the three POSTs**, because only
  a lifecycle fn can refuse a body or change a status:
  - Five body rules answer 400 `INVALID_INPUT` before any call: `tune` with a
    non-empty `includeDomains`; `fromDate` not before `toDate`; `outputType`
    `structured` without `structuredOutputSchema`; `instructions` without
    `schema`; and a schema given as text that is not the JSON text of a
    `type: "object"` schema. A compiled schema cannot hold them (the openai
    preflight).
  - 401, 402, 403 and 429 refuse Monid's one Linkup organization, whatever
    the caller sent: a neutral 502 `PROVIDER_UNAVAILABLE`, Linkup's status as
    `providerHttpStatus`, an ERROR log.
  - A 2xx that is not a JSON object, or a task creation without an `id`: a
    502 `INCOMPLETE_ANSWER` with `providerHttpStatus` 200 and an ERROR log.
    A call lost in transit (a timeout or a cut-off body included) answers the
    same 502 without `providerHttpStatus`. It is not thrown: a thrown
    transport failure is retriable, Linkup may have charged the call, and it
    has no idempotency key.
  - Every other status is relayed as Linkup sent it. No `fromError`.
- **Research is one upstream task.** Linkup charges it when it is created, so
  the hold is the whole price. The poll reads `GET /research/{id}` every
  10 s and gives up after 30 minutes. A read lost in transit, or answered
  408, 425, 429 or 5xx, is repeated after 30 s: the task is already paid.
  Any other non-2xx is the neutral 502. `failed` is a 500 `RESEARCH_FAILED`
  with Linkup's text, free to the caller. The output drops the task `id`.
  There is no `lifecycle.stop`: Linkup has no cancel call.
- **Inputs.** Each `schema/inputs.ts` mirrors the OpenAPI request body
  (`SearchInput`, `FetchInput`, `PostResearchInput`) as a strict object, so a
  field that could move the price is never sent unpriced.
  - Binding defaults, all sent: `depth` `fast` and `outputType`
    `searchResults` on `search` (Linkup requires both), `mode` `standard`
    and `renderJs` `false` on `fetch`, `reasoningDepth` `L` and `outputType`
    `sourcedAnswer` on `research` (Linkup's documented defaults).
  - `maxResults` stops at 20: Linkup cuts a higher number without an error.
  - A date must be later than 1970-01-01, and a schema object must have
    `type: "object"` at its root (both Linkup's OpenAPI).
  - A flag is a boolean, or "true" / "false" in any letter case, and is sent
    as the boolean. A null date or schema is not sent.
- **Timeouts**: 90 s on `search` and `fetch`; 30 s a request, 30 minutes a
  run and a 10 s poll on `research`.
- **Categories**: `web-search` (search, research), `web-extraction` (fetch).
- **Fixtures**: trimmed recordings (`deno task record`) of a search, a
  sourced answer, a fetch and a 401 on each of the two; synthetic chains for
  an empty search, a target page that is a 404, and a completed and a failed
  research task. The other cases are written in `provider.test.ts`.

## Capabilities

- `linkup-connector`.

## Non-goals

- Linkup's task list and read by id (`GET /research`, `GET /research/{id}`)
  as endpoints: they answer for every caller's tasks on one organization.
- `/tasks`, `/extract` (closed beta), `/rewind`, `/responses` and
  `/credits/balance` (account plumbing).
- Host settings, not part of the connector: selling Linkup to signed-in
  workspaces only (not over x402 or MPP), and per-workspace rate limits.
  Linkup allows the whole organization 10 requests a second, so production
  gives `search` and `fetch` together a token bucket of 2 a second with a
  burst of 3, each of them 60 a minute, and `research` 5 a minute and 20 an
  hour.
- Recording Monid's own cost of a call the caller does not pay for (a failed
  or timed-out research task, an unusable 2xx). The engine zero-bills every
  non-2xx envelope and has no field for it, so the log line of a failed task
  or an unusable answer carries the request fields that set the price.

## Impact

New connector tree and 3 new ids in `connectors/ids.lock.json`. No new
`Unit`, preset, hook or category, and no compiler or engine change.
