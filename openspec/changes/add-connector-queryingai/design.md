# Design: add-connector-queryingai

## Decision Record

### D1. Endpoint-scoped hybrid lifecycle (rather than provider-level)

- **Context:** Single-protocol async connectors (e.g. `connectors/apify/provider.ts`) attach shared `lifecycle.start`/`poll` hooks at the provider level so every endpoint inherits them automatically. However, `queryingai` exposes two distinct execution protocols on the same `https://api.querying.ai/v1` base URL:
  - 19 task-backed endpoints (`answers/*`, `serp/*`, `search`, `commerce/*`, `social/*`, `ads/*`) return a `{ success, task, credits, response }` envelope synchronously when the task finishes within the server wait window, or `202` / in-progress status with `task.id` to poll at `GET /v1/async/task/{id}`.
  - `queryingai#scrape` (`POST /v1/scrape`) is purely synchronous and returns an Exa contents-compatible `{ requestId, results, statuses, searchTime }` envelope with no task object and no polling route.
- **Decision:** Keep `connectors/queryingai/provider.ts` lifecycle-free and place the shared `taskStart`/`taskPoll` functions in `connectors/queryingai/schema/lifecycle.ts`, attached to each of the 19 task-backed endpoints (the same mixed sync/async pattern used by `connectors/firecrawl/`).
- **Consequences:**
  - `queryingai#scrape` retains pure declarative execution (`lifecycle === undefined`), matching `AGENT.md`'s rule that provider-level hooks fall through to every endpoint and would override synchronous endpoints.
  - Because `taskStart` and `taskPoll` derive the status URL from `data.request.url` with zero per-endpoint literals, normalization and content-addressing intern all 19 endpoints onto **one** `fnTable` entry for `start` and **one** `fnTable` entry for `poll` (verified in `connectors/queryingai/provider.test.ts`).

### D2. RFC 7240 `Prefer: wait=45` on task submissions

- **Context:** Production `querying.ai` holds synchronous product-route connections open longer than a 65 s HTTP client timeout (`SYNC_TASK_WAIT_SECONDS`), which would abort slow tasks (`google-ai-overviews`, `meta-ai`, `google-news`) before the client receives `202` and `task.id`.
- **Decision:** `taskStart` sends `Prefer: wait=45` (honored by querying.ai's `syncWait` handler) with `requestMs: 65_000` and `runMs: 360_000`.
- **Consequences:** Fast tasks still complete in a single round-trip (`200 COMPLETED`), while slower tasks return `202` with `task.id` at 45 s (20 s before the HTTP timeout) and finish cleanly via `taskPoll`.
