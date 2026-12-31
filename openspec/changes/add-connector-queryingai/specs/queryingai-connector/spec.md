# queryingai-connector (delta)

## ADDED Requirements

### Requirement: querying.ai provider with receipt-based credit settlement
The `queryingai` provider SHALL declare name `queryingai`, `request.baseUrl`
`https://api.querying.ai/v1`, auth `presets.auth.bearer()`, credit pool
`default` ("querying.ai credits"), a provider-level `usage.consolidate` that
plucks `$.credits` from the raw response envelope and claims
`creditsCharged` when present (falling back to the derived fold when absent,
as on `/v1/scrape`), and a provider-level `output.fromError` that normalizes
standard `{ success: false, error: { code, message } }`, in-body task failure
`{ task: { status: "FAILED" }, error: "CODE: message" }`, and `/v1/scrape`
`{ requestId, error, tag }` errors into `{ message, code?, raw }`. The
provider SHALL NOT declare a lifecycle so synchronous `/v1/scrape` keeps
declarative execution.

#### Scenario: Vendor receipt wins and is stripped from output
- **WHEN** a task endpoint completes with `credits: { creditsCharged: 1 }`
- **THEN** usage settles at `{ credits: { default: 1 }, evidence: ... }` and
  `credits` is absent from the delivered output

#### Scenario: Non-2xx and task FAILED responses settle at zero
- **WHEN** any endpoint receives a 401/400 error or a task with
  `task.status === "FAILED"`
- **THEN** `isProviderError` is true, usage is `{ credits: {}, evidence: {} }`,
  and `output` carries normalized `message`, `code` and `raw`

### Requirement: Interned hybrid sync-with-async-fallback lifecycle
All 19 task-backed endpoints (`answers/*`, `serp/*`, `search`, `commerce/*`,
`social/*`, `ads/*`) SHALL share byte-identical `lifecycle.start` and
`lifecycle.poll` functions interned to one fnTable entry per phase. `start`
SHALL settle immediately on `200` `COMPLETED`, synthesize `httpStatus: 500`
(`providerHttpStatus: res.status`) on `FAILED`, return non-2xx as COMPLETED
data, and park `RUNNING` with `externalRunId: task.id` on `202` or
in-progress statuses. `poll` SHALL query
`GET <origin>/v1/async/task/{id}`, keep `RUNNING` with a 5 s backoff on
transient `408`/`429`/`500`/`502`/`503`/`504` status lookups, and settle
`COMPLETED` or synthesized `500` `FAILED` on terminal task statuses.

#### Scenario: One interned fn per phase across all 19 task endpoints
- **WHEN** the compiled bundle is inspected
- **THEN** all 19 task endpoints reference the exact same `lifecycle.start`
  and `lifecycle.poll` `$fn` hashes, and `queryingai#scrape` carries no
  lifecycle

#### Scenario: Transient status lookup errors do not fail a running task
- **WHEN** `GET /v1/async/task/{id}` answers `429` then `503` before
  `200 COMPLETED`
- **THEN** the run completes 200 with full output and settled usage

### Requirement: Faithful input mirrors, accurate rate cards and tenant isolation
Every endpoint's `schema/inputs.ts` SHALL mirror querying.ai's admission
rules with optionality only (no `.default()`) and SHALL exclude shared-key
cross-tenant controls (`continueFrom`, `select`, `idempotencyKey`, `webhook`,
`priority`, `tag`). Binding-level defaults (`pages` on Google Search/News,
`limit` on Meta/Google Ad Library searches) SHALL live in `endpoint.ts`.
Every input-gated surcharge (`followUps`, `state`/`location`,
`include.html`/`rawHtml` on charged engines, `include.analysis`,
`include.resolvedPlaces`, `GOOGLE_SERP` `gotoMode` 2x live multiplier and
`render`/`aiOverview`, `WEB_SEARCH` `pro`, and Ad Library `limit`/`details`
batch pricing) SHALL be modeled so `estimateEndpoint` and settled `evidence`
match querying.ai's published credit schedule.

#### Scenario: Google Search synchronous live gotoMode multiplier
- **WHEN** `queryingai#serp/google/search` is estimated without `gotoMode`
- **THEN** the estimate is `0.4` credits (2× live default), while
  `gotoMode: "none"` estimates `0.2` credits, and `gotoMode: "deferred"` is
  rejected with `INVALID_INPUT`
