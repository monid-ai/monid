# Proposal: add-connector-valyu

## Why

Valyu provides source-aware retrieval across web, news, academic, financial,
and proprietary datasets, URL content extraction, and autonomous multi-step
DeepResearch agents that produce cited reports, deliverables, and versioned
targeted edits. A native connector exposes Search, synchronous Contents, and
DeepResearch task execution, editing, versioning, sharing, and management
through the existing engine and async run protocol.

## What Changes

- `connectors/valyu`: API-key provider (`x-api-key`, `https://api.valyu.ai`)
  with 15 endpoints aligned to Valyu OpenAPI v2.3.0 (verified 2026-12-08):
  - Synchronous `POST /v1/search` (`scope_policy`, `include_image_links`,
    `hls_coverage`, `YYYY` / date / datetime bounds, filters, historical cache)
    and synchronous `POST /v1/contents` (`max_age`, `include_image_links`,
    `historical_cache`, URL limits, summaries, structured extraction).
  - Async `POST /v1/deepresearch/tasks` (`start` / `poll` / `stop` lifecycle,
    freeform `query` or `workflow_id` + `workflow_params`, modes `instant`
    through `max`, tools, deliverables, files, URLs, search config, sharing)
    and async `POST /v1/deepresearch/tasks/{id}/edit` (`start` / `poll`
    lifecycle with `Idempotency-Key` and inline `200` or polled `202`).
  - Free task-scoped endpoints: `status` (with `?version=N`), `edits`,
    `edits/{edit_id}`, `versions`, `versions/{n}/restore`, `update`, `cancel`,
    `delete`, `public`, `share` (GET), and `share/update` (POST `/share`).
- One US-dollar credit pool (`default`, 1 credit = `$0.00625`). Vendor USD
  receipts settle actual usage (`total_deduction_dollars`, `total_cost_dollars`,
  `cost_detail.total_usd` / `cost`) with integer nanodollar evidence.
  - Contents estimates `$0.00125` per unique URL (`$0.00375` with `summary`).
  - DeepResearch estimates mode base price (`$0.05`–`$15.625`) plus extra URLs
    beyond 10 (`$0.05` each) and typed deliverables; runtime tool calls and OCR
    settle from the completed receipt. Failed tasks and queued cancellations
    settle zero; running cancellations settle the mode base price.
  - Search returns an explicitly empty pre-run estimate (source-dependent
    per-result pricing).
  - Free DeepResearch endpoints override `consolidate` and `evidence` so status
    reads preserve cost provenance and never double-bill.
- Synthetic replay fixtures, compiled-artifact tests (including lifecycle stop
  and retry paths), credential-gated live tests, connector README, and 15
  Valyu identity-lock entries.
- Extend sensitive-file ignore patterns in `.gitignore`.

## Capabilities

- `valyu-connector`.

## Non-goals

- Account-wide listings (`GET /v1/deepresearch/list`,
  `GET /v1/deepresearch/batches`), omitted for shared-API-key tenant isolation.
- Multi-step DeepResearch Batches (`/v1/deepresearch/batches*`), where
  `POST /batches/{id}/tasks` inherits `mode` from the batch and returns `202`
  without per-call cost receipts.
- HITL (`hitl` / `POST /v1/deepresearch/tasks/{id}/respond`) and `webhook_url`
  (incompatible with auto-polled lifecycles).
- Deprecated `POST /v1/answer` (sunsetting 2026-12-17; replaced by DeepResearch
  `mode: "instant"`), async Contents jobs, Datasources, Workflow CRUD, and
  permission-gated Search caps above 20.
- No schema/engine, taxonomy, dependency, or version change.

## Sources

Valyu's live [OpenAPI v2.3.0](https://docs.valyu.ai/api-reference/openapi.json),
[Pricing](https://docs.valyu.ai/pricing),
[Search](https://docs.valyu.ai/api-reference/endpoint/search),
[Contents](https://docs.valyu.ai/api-reference/endpoint/contents),
[DeepResearch](https://docs.valyu.ai/guides/deepresearch), and
[Report Editing](https://docs.valyu.ai/guides/deepresearch-editing)
references (verified 2026-12-08).
