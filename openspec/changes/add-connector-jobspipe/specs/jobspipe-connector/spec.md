# jobspipe-connector (delta)

## ADDED Requirements

### Requirement: JobsPipe provider definition
The jobspipe provider SHALL declare name `jobspipe`, `request.baseUrl`
`https://api.jobspipe.dev/v1`, auth `presets.auth.bearer()` with the
default `{apiKey}` credential shape (env `JOBSPIPE_API_KEY`), timeouts
90 s request / 90 s run, ONE credit pool `default` ("JobsPipe credits"),
categories `jobs`, `company-enrichment`, `compensation` and
`people-enrichment`, a provider-level `lifecycle.start` (with a
`creditsCharged` state) and a provider-level `usage.consolidate`, and no
`output.fromError`.

#### Scenario: Identities and shared fns
- **WHEN** the bundle is compiled
- **THEN** it carries exactly the 38 jobspipe ids of production's catalog
  paths without `/v1` (from `jobspipe#apply/answers` to
  `jobspipe#technologies/{slug}`), every doc shares one bearer inject, one
  `lifecycle.start` and one `consolidate`, and no doc declares `fromError`

### Requirement: Production's rate card in JobsPipe credits
Every paid endpoint SHALL be `PER_UNIT · RESULT` on `default` with
`consumes.amount` equal to the credits of one unit on production's card,
a flat price counting as a unit of 1 or 0 a call, and plan, export
estimate, company summary, suggest, resolve, liveness and coverage SHALL
be FREE.

#### Scenario: The card
- **WHEN** the bundle is compiled
- **THEN** the amounts are 1 per job (search), 3 per company (hiring
  companies, company search), 1 per notice (layoffs), 1 per queued job, 2
  per question the model answers with a draft or a choice, 25 per work
  email found, 199 per phone found, 3 per new verdict, 45 per person, and
  flat: agentic search 20, aggregate and
  stack scan 5, apply form 1, and 3 on the company page, changes, lookup,
  a company's technologies, the technologies list, one technology, the 10
  insights GETs and the salary benchmark

#### Scenario: A flat price bills nothing for an already-paid answer
- **WHEN** `jobspipe#jobs/companies/{key}` (the company page) answers 200
  with `metadata.credits_charged: 0`, the page already returned this month
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: Settlement on the credits JobsPipe charged
The receipt SHALL be the first whole number of 0 or more among
`metadata.credits_charged`, a top-level `credits_charged` and a 2xx's
`X-Credits-Charged` header (kept in lifecycle state). `consolidate` SHALL
claim it on `default` unless the doc is FREE, and each endpoint's
`evidence` SHALL count it in the endpoint's unit (credits ÷ the unit's
credits).

#### Scenario: Search units are the credits charged
- **WHEN** `jobspipe#jobs/search` with `include_technologies: true`
  returns 3 jobs and `metadata.credits_charged: 4`
- **THEN** usage is `{credits: {default: 4}, evidence: {RESULT: 4}}`

#### Scenario: Everything already paid this month is free
- **WHEN** the same search returns 3 jobs with `credits_charged: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: The header receipt settles the apply endpoints
- **WHEN** `jobspipe#apply/form` answers 200 with `X-Credits-Charged: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A FREE doc never claims
- **WHEN** `jobspipe#jobs/plan` answers 200 with `credits_charged: 5`
- **THEN** usage is `{credits: {}, evidence: {}}`

### Requirement: Without a receipt the card rule bills
Without a receipt, or with a malformed one, the endpoint's documented card
rule SHALL bill, and the 18 endpoints whose answers carry a receipt SHALL
log a WARN `receipt_missing`.

#### Scenario: A malformed receipt falls back to the card
- **WHEN** `jobspipe#enrich/people` returns 2 people with
  `credits_charged` of `"0"`, `-1`, `1.5` or `null`
- **THEN** usage is `{credits: {default: 90}, evidence: {RESULT: 2}}` and a
  WARN naming `receipt_missing` is logged

#### Scenario: No header on the apply form
- **WHEN** `jobspipe#apply/form` answers 200 with fields and no
  `X-Credits-Charged`
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`

#### Scenario: A stack scan that detected something costs 5
- **WHEN** `jobspipe#stack/scan` answers 200 with a non-empty `detected`
- **THEN** usage is `{credits: {default: 5}, evidence: {RESULT: 1}}`; with
  `detected: []` it is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Apply answers without a header
- **WHEN** `jobspipe#apply/answers` answers 200 without
  `X-Credits-Charged`, with a `model` and two `choice`, one `draft` and one
  `human` answer
- **THEN** usage is `{credits: {default: 6}, evidence: {RESULT: 3}}`; with
  `model: null` it is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: An aggregate without a receipt
- **WHEN** `jobspipe#jobs/aggregate` answers 200 without a receipt and with
  a group in `data`
- **THEN** usage is `{credits: {default: 5}, evidence: {RESULT: 1}}`; with
  `data: []` it is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: Refusals on Monid's account are neutral
The provider's `lifecycle.start` SHALL answer a 401, 402 or 403, and a 503
from `/enrich/*`, as 503 `{error: "provider_unavailable", message}` with
the vendor status as `providerHttpStatus`, zero usage and one ERROR log
line. Every 429 SHALL answer `{error: "rate_limited", message,
retry_after_seconds}` (`lookups_busy` for `credits_in_use`), the wait
being the body's `retry_after_seconds`, else a numeric `Retry-After`, else
2, in whole seconds.

#### Scenario: A 402 carries no checkout link
- **WHEN** `jobspipe#jobs/search` receives 402 with a top-up URL
- **THEN** the run answers 503 `provider_unavailable`, `providerHttpStatus`
  402, usage `{credits: {}, evidence: {}}`

#### Scenario: A 503 outside the contact lookups is relayed
- **WHEN** `jobspipe#jobs/search` receives 503 `{error:
  "service_unavailable"}`
- **THEN** the output is that body, at zero usage

#### Scenario: The wait comes from the body first
- **WHEN** a 429 carries `retry_after_seconds: 7.2` and `Retry-After: 30`
- **THEN** the output's `retry_after_seconds` is 8

### Requirement: Account data never reaches the caller
Every endpoint's output SHALL lose the top-level `credits_charged` and, in
`metadata`, `credits_charged`, `credits_remaining`, `credits_allowance`,
`jobs_already_paid`, `technologies_credits_charged`,
`technologies_already_paid`, `companies_already_paid` and
`notices_already_paid`.

#### Scenario: The search metadata keeps only the page
- **WHEN** a search answers `metadata` with `total_results`, `next_cursor`
  and every account field
- **THEN** the output's `metadata` is `{total_results, next_cursor}`

### Requirement: Contact lookups and the export estimate lose their account fields
The work email and phone items SHALL lose `credits`, answer `cached` as
`enriched` and an item refused on the account as a plain `error`; verify
items SHALL lose `credits` and `cached`; people SHALL lose `cached`; the
export estimate SHALL lose `balance`, `stops_at_balance`,
`new_jobs_credits` and `new_jobs_credits_exact`.

#### Scenario: A refused work email item
- **WHEN** `jobspipe#enrich/email` answers an item `insufficient_credits`
- **THEN** the item answers `status: "error"` without a message or
  `credits`, and one ERROR naming the refused items is logged

### Requirement: The page limit sent is the one the hold reads
The paged endpoints SHALL send a limit on the wire: search, hiring
companies and company search fill a missing `limit` with 25 and send one
above 100 as 100; layoffs fills 25; people sends a missing `limit` as 10;
the apply queue sends a missing `search.limit` or `limit` as 25. Each
estimate SHALL read the same number.

#### Scenario: People without a limit
- **WHEN** `jobspipe#enrich/people` runs with `{q: "data engineers"}`
- **THEN** the wire body carries `limit: 10` and the estimate is
  `{credits: {default: 450}, evidence: {RESULT: 10}}`

#### Scenario: Search above the cap
- **WHEN** `jobspipe#jobs/search` runs with `limit: 500`
- **THEN** the wire body carries `limit: 100`

### Requirement: Inputs mirror the vendor's OpenAPI with production's differences
Every `schema/inputs.ts` SHALL mirror the vendor's request schema of
2026-12-20 with optionality only, and the bindings SHALL apply
production's differences: no `blur_company_data`, `crm_status_or`,
`crm_status_not` or `signal_id`; work emails only; verify 1 to 25
addresses; phone at most 50 items; person fields not blank; the company
page key pattern; typed strict `filters`, which on the apply queue also
take `job_id_or`, `job_ids` and `semantic_query`.

#### Scenario: A personal email lookup is refused before the wire
- **WHEN** `jobspipe#enrich/email` runs with an item of `type: "personal"`
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: The queue's filters
- **WHEN** `jobspipe#apply/queue` runs with `filters: {job_id_or: [...]}`
- **THEN** the input is accepted; with `max_per_company`, `delta_cursor` or
  a CRM status filter in `filters` the run fails INVALID_INPUT, reported on
  `filters`
