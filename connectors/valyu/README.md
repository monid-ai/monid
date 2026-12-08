# Valyu

Native connector for the [Valyu API](https://docs.valyu.ai) (OpenAPI v2.3.0):
synchronous Search and Contents retrieval plus autonomous DeepResearch task
execution, targeted report/deliverable editing, versioning, sharing, and task
management.

| Endpoint                                                | Method   | Purpose                                                                     |
| ------------------------------------------------------- | -------- | --------------------------------------------------------------------------- |
| `valyu#v1/search`                                       | `POST`   | Ranked web, news, academic, and proprietary-source search                   |
| `valyu#v1/contents`                                     | `POST`   | Synchronous URL content extraction, summaries, and structured extraction    |
| `valyu#v1/deepresearch/tasks`                           | `POST`   | Autonomous multi-step DeepResearch (async poll + cancel lifecycle)          |
| `valyu#v1/deepresearch/tasks/{id}/status`               | `GET`    | Read task status, report, deliverables, or historical `?version=N`          |
| `valyu#v1/deepresearch/tasks/{id}/update`               | `POST`   | Send a follow-up instruction to a running task before writing starts        |
| `valyu#v1/deepresearch/tasks/{id}/cancel`               | `POST`   | Cancel a running, queued, awaiting_input, or paused task                    |
| `valyu#v1/deepresearch/tasks/{id}/delete`               | `DELETE` | Permanently delete a completed, failed, or cancelled task                   |
| `valyu#v1/deepresearch/tasks/{id}/edit`                 | `POST`   | Targeted natural-language edit of a completed report or deliverable (async) |
| `valyu#v1/deepresearch/tasks/{id}/edits`                | `GET`    | List edit records submitted for a task                                      |
| `valyu#v1/deepresearch/tasks/{id}/edits/{edit_id}`      | `GET`    | Read status and line-level diff of a single edit                            |
| `valyu#v1/deepresearch/tasks/{id}/versions`             | `GET`    | List immutable task versions (`original`, `edit`, `restore`) and head       |
| `valyu#v1/deepresearch/tasks/{id}/versions/{n}/restore` | `POST`   | Synchronously restore an earlier version `n`                                |
| `valyu#v1/deepresearch/tasks/{id}/public`               | `POST`   | Toggle public share-link visibility                                         |
| `valyu#v1/deepresearch/tasks/{id}/share`                | `GET`    | List people and domains shared on a report                                  |
| `valyu#v1/deepresearch/tasks/{id}/share/update`         | `POST`   | Atomically add or remove people and company domains on a report             |

## Credentials

Set `VALYU_CREDENTIALS_API_KEY` (preferred), or the `VALYU_API_KEY` alias. The
engine injects `x-api-key` at the transport boundary. Obtain a key at
[platform.valyu.ai](https://platform.valyu.ai); never put it in request bodies.

## Examples

```sh
deno task engine:run 'valyu#v1/search' --body '{"query":"quantum error correction","search_type":"all","max_num_results":5}'

deno task engine:run 'valyu#v1/search' --body '{"query":"GLP-1 cardiovascular outcomes","included_sources":["valyu/valyu-pubmed","valyu/valyu-arxiv"],"scope_policy":"strict","max_num_results":5}'

deno task engine:run 'valyu#v1/contents' --body '{"urls":["https://example.com"],"summary":true,"max_age":3600}'

deno task engine:run 'valyu#v1/deepresearch/tasks' --body '{"query":"Compare Q3 2026 revenue and margin guidance for Datadog and Dynatrace","mode":"standard","output_formats":["markdown","pdf"]}'

deno task engine:run 'valyu#v1/deepresearch/tasks/{id}/edit' --path-params '{"id":"<task_id>"}' --body '{"instruction":"Cut the executive summary to 3 bullets","focus":{"section":"Executive Summary","scope":"strict"},"wait_seconds":15}'

deno task engine:run 'valyu#v1/deepresearch/tasks/{id}/status' --path-params '{"id":"<task_id>"}' --query-params '{"version":1}'
```

### Search and Contents notes

Search exposes the standard 1–20 result limit, dataset/preset/collection
filters, `scope_policy` (`advisory` or `strict`), `include_image_links`,
`hls_coverage`, `fast_mode`, and `historical_cache`. `start_date` and `end_date`
accept `YYYY`, `YYYY-MM-DD`, or ISO-8601 datetimes (sub-day timestamps require
`historical_cache: true`).

Contents accepts 1–10 HTTP/HTTPS URLs and stays synchronous (`async: true`,
`webhook_url`, and unknown fields are rejected). Supports `summary` (boolean,
500-char instructions, or JSON Schema), `extract_effort`, `screenshot`,
`include_image_links`, `max_age` (0–2,592,000 s), and `historical_cache`. HTTP
206 preserves partial successes; HTTP 422 means all URLs failed and settles zero
usage.

### DeepResearch notes

`valyu#v1/deepresearch/tasks` runs asynchronously via Monid's `start` / `poll` /
`stop` lifecycle (`POST /v1/deepresearch/tasks` → poll
`GET /v1/deepresearch/tasks/{id}/status` → cancel via
`POST /v1/deepresearch/tasks/{id}/cancel` on stop). Accepts either a freeform
brief (`query`) or a Valyu Workflow (`workflow_id` + `workflow_params`), which
are mutually exclusive. `webhook_url` and `hitl` are omitted from the
auto-polled binding.

`valyu#v1/deepresearch/tasks/{id}/edit` runs asynchronously: it sends an
`Idempotency-Key` derived from `runId`, returns immediately on inline `200`
(`applied` or `declined`), and polls `GET /edits/{edit_id}` on `202`.

## Usage

The shared `default` credit pool is **US dollars** (Valyu prices in credits at
1,600 credits /
$10 PAYG = `$0.00625`/credit and reports USD totals in API
receipts; verified 2026-12-08 against [pricing](https://docs.valyu.ai/pricing)).
Evidence records integer nanodollars under`CREDIT`at`$0.000000001`
per unit, matching every Valyu rate without rounding drift.

- **Search**: per returned result, source-dependent (e.g. `$0.000625`/web,
  `$0.0003125`/arXiv or PubMed). Returns an explicitly empty pre-run estimate
  (no quote or admission hold, not free). `total_deduction_dollars` settles the
  actual bill and is plucked from top-level output.
- **Contents**: estimates `$0.00125` (0.2 credits) per unique URL, or `$0.00375`
  (0.6 credits) when `summary` is enabled (`$0.00125` base + `$0.0025` AI
  processing). Failed and `not_found` URLs are free. `total_cost_dollars`
  settles the actual bill and is plucked from top-level output; missing receipts
  fall back to explicit `results[].price` plus `$0.0025` per
  `summary_success: true`.
- **DeepResearch (`tasks`)**: estimates mode base price (`instant` `$0.05`,
  `fast` `$0.15625`, `standard` `$0.625`, `heavy` `$3.125`, `max` `$15.625`)
  plus extra URLs beyond 10 (`$0.05` each) and typed deliverables
  (`xlsx`/`pptx`/`docx` `$0.34375`, `html` `$0.625`, first `csv`/`json` free
  then `$0.09375`, `pdf` free). Runtime tool invocations (`screenshots`,
  `code_execution`, `browser_use`, `x_search`), OCR (`$0.015`/scanned page), and
  untyped string deliverables settle from `cost_detail.total_usd` / `cost`.
  Top-level `cost`, `cost_credits`, `cost_detail`, `cost_breakdown`, and
  `cost_breakdown_credits` are plucked from output. Failed tasks and queued
  cancellations are free; cancelling a running task settles the mode base price.
- **DeepResearch status, edit, version, sharing, and management endpoints**:
  FREE (`UsageModelKind.FREE`) with explicit no-op `consolidate` and `evidence`
  overrides so reading a task's status leaves cost fields intact as provenance
  and never double-bills.

## Exclusions

- Account-wide listings (`GET /v1/deepresearch/list`,
  `GET /v1/deepresearch/batches`) are omitted because all callers share one API
  key and listing tasks would expose other tenants' task IDs.
- Multi-step DeepResearch Batches (`/v1/deepresearch/batches*`) are omitted
  because `POST /batches/{id}/tasks` inherits `mode` from the batch and returns
  `202` with no per-call cost receipt.
- HITL (`hitl` / `POST /v1/deepresearch/tasks/{id}/respond`), webhooks,
  deprecated `POST /v1/answer` (sunsetting 2026-12-17; use DeepResearch
  `mode: "instant"`), async Contents jobs, Datasources, and Workflow CRUD are
  outside this connector's scope.

## Verification

```sh
deno test --allow-read --allow-env --allow-write connectors/valyu
deno task catalog endpoints --provider valyu
deno task catalog inspect 'valyu#v1/deepresearch/tasks'
```

Fixtures carry the `synthetic-` prefix (derived from Valyu OpenAPI v2.3.0
examples, not live recordings). Live tests gate on `VALYU_CREDENTIALS_API_KEY`
or `VALYU_API_KEY` (`deno task test:live --filter valyu`) and consume account
credits.

Sources: [OpenAPI v2.3.0](https://docs.valyu.ai/api-reference/openapi.json),
[Pricing](https://docs.valyu.ai/pricing),
[Search](https://docs.valyu.ai/api-reference/endpoint/search),
[Contents](https://docs.valyu.ai/api-reference/endpoint/contents),
[DeepResearch](https://docs.valyu.ai/guides/deepresearch).
