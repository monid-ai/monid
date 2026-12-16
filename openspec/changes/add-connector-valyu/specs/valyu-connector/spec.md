# valyu-connector (delta)

## ADDED Requirements

### Requirement: Valyu provider, Search, and synchronous Contents
The provider SHALL use `https://api.valyu.ai`, header `x-api-key`, and the
standard `apiKey` credential convention. It SHALL expose `valyu#v1/search`
and `valyu#v1/contents` declaratively without a provider-level lifecycle.

#### Scenario: Authenticated Search request
- **WHEN** a valid Search body is executed (including `scope_policy`,
  `include_image_links`, `hls_coverage`, or `YYYY` / date / datetime bounds)
- **THEN** one POST goes to `https://api.valyu.ai/v1/search`
- **AND** the engine injects `x-api-key`, not Bearer authorization
- **AND** source metadata and result content remain in the output.

#### Scenario: Synchronous Contents binding
- **WHEN** Contents supplies 1–10 HTTP/HTTPS URLs with optional `summary`,
  `max_age`, `include_image_links`, `historical_cache`, `screenshot`, or
  `extract_effort`
- **THEN** the compiled input gate accepts the request
- **AND** `async: true`, `webhook_url`, `max_age > 2592000`, or unknown fields
  fail `INVALID_INPUT` before transport execution.

### Requirement: Async DeepResearch task lifecycle
The connector SHALL expose `valyu#v1/deepresearch/tasks` using Monid's
`lifecycle.start`, `lifecycle.poll`, and `lifecycle.stop` hooks, accepting
mutually exclusive freeform (`query`) or workflow (`workflow_id` +
`workflow_params`) inputs and rejecting `webhook_url`, `hitl`, and deprecated
`model`/`input` aliases at the binding.

#### Scenario: Submit, poll, and settle
- **WHEN** `POST /v1/deepresearch/tasks` returns HTTP 202 with `deepresearch_id`
- **THEN** the run enters `RUNNING`, polls
  `GET /v1/deepresearch/tasks/{id}/status` with adaptive cadence, retries
  transient 408/429/5xx lookups with backoff, and completes on `completed`
- **AND** top-level `cost`, `cost_credits`, `cost_detail`, `cost_breakdown`,
  and `cost_breakdown_credits` are consolidated into USD `usage` without
  modifying nested content or source metadata.

#### Scenario: Failed task and stop teardown
- **WHEN** a polled task finishes with `status: "failed"` (even with nonzero
  `cost`)
- **THEN** it completes as a synthesized HTTP 500 provider error
  (`providerHttpStatus: 200`) with zero usage.
- **WHEN** `lifecycle.stop` cancels a task via
  `POST /v1/deepresearch/tasks/{id}/cancel` and checks status
- **THEN** a running cancellation with nonzero cost or an already-completed
  task settles via `COMPLETED`, a queued free cancellation returns
  `STOPPED_UNSETTLED`, and an unconfirmed cancel returns `UNRESOLVED`.

### Requirement: DeepResearch editing, versioning, status, sharing, and task management
The connector SHALL expose task-scoped free endpoints for `status` (with
optional `?version=N`), async `edit` (inline `200` or polled `202` via
`GET /edits/{edit_id}` with `Idempotency-Key`), `edits`, `edits/{edit_id}`,
`versions`, `versions/{n}/restore`, `update`, `cancel`, `delete`, `public`,
`share` (GET), and `share/update` (POST `/share`). Account-wide list endpoints
SHALL NOT be exposed under the shared API key.

#### Scenario: Free status read preserves cost provenance
- **WHEN** `valyu#v1/deepresearch/tasks/{id}/status` reads a completed task
  with `cost` and `cost_detail`
- **THEN** usage is `{credits: {}, evidence: {}}` and all cost fields remain in
  the returned output unchanged.

#### Scenario: Async report edit
- **WHEN** `POST /v1/deepresearch/tasks/{id}/edit` answers HTTP 202 `running`
- **THEN** the lifecycle polls `GET /v1/deepresearch/tasks/{id}/edits/{edit_id}`
  until `applied` or `declined` (HTTP 200) or `failed` (synthesized HTTP 500)
- **AND** usage is empty.

### Requirement: Dollar-denominated billing and honest estimates
Billable endpoints SHALL share one US-dollar pool (`default`) with integer
nanodollar `CREDIT` evidence (`$0.000000001` per unit). Present vendor USD
receipts (including explicit zero) SHALL take precedence over fallbacks;
negative or non-numeric receipts SHALL fail closed (`FN_CONTRACT`); HTTP
provider errors SHALL settle zero usage.

#### Scenario: Contents pricing and partial results
- **WHEN** Contents estimates three URLs with one duplicate
- **THEN** the estimate is `$0.0025` without `summary` and `$0.0075` with
  `summary` (`$0.00125` / `$0.00375` per unique URL).
- **WHEN** Contents returns HTTP 206 with one success and one failure
- **THEN** only the successful URL bills; HTTP 422 bills zero.

#### Scenario: DeepResearch estimates
- **WHEN** `valyu#v1/deepresearch/tasks` estimates a task
- **THEN** it sums the mode base price (`instant` `$0.05`, `fast` `$0.15625`,
  `standard` `$0.625`, `heavy` `$3.125`, `max` `$15.625`), extra URLs beyond
  10 (`$0.05` each), and typed deliverables (`xlsx`/`pptx`/`docx` `$0.34375`,
  `html` `$0.625`, extra `csv`/`json` beyond first free `$0.09375`, `pdf` `$0`).
