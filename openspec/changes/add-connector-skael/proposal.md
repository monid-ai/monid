# Proposal: add-connector-skael

## Why

Skael API (https://api.skael.de) is a German company data API: Skael's own
mirror of the German commercial register (Handelsregister) and SMTP-level
email verification, one bearer key, documented in OpenAPI 3.1
(https://api.skael.de/openapi.json). The catalog has firmographic and
people providers, but none that reads the German commercial register: the
canonical register id, legal form, register court and number, insolvency
status and representatives of a German company.

## What Changes

- **connectors/skael**: provider (`presets.auth.bearer()` on
  `https://api.skael.de`, 30 s request / 120 s run / 1 s poll) and 4
  endpoints:
  - `skael#api/enrichments/search_company` (`company-enrichment`):
    filtered register search (query, page / cursor, per_page and a strict
    `filters` object: legal_form, city, court, postal_code,
    register_status, status, insolvency, purpose, role, capital_min,
    capital_max, industry_code). The filter keys Skael documents as "not
    available" (register_type, state, has_financials, founded_from,
    founded_to; they answer 422) are left out.
  - `skael#api/enrichments/autocomplete_company` (`company-enrichment`):
    company-name typeahead, `query` 3 to 255 characters.
  - `skael#api/enrichments/get_company` (`company-enrichment`): one
    register profile by `company_id` or by `register_type` +
    `court_code` + `register_number`.
  - `skael#api/enrichments/verify_email` (`people-enrichment`): SMTP-level
    verification of one address.
- **One provider lifecycle**: every endpoint is a Skael "enrichment"
  (`POST /api/enrichments/<type>`, read at `GET /api/enrichments/{id}`).
  `start` submits with `async: true` and `Idempotency-Key:
  {runId}:submit`; `poll` long-polls the read
  (`?wait=true&wait_time=10`). 202 and queued / processing / waiting /
  timeout keep polling, 408 / 429 / 5xx on the read hold the run open
  (honoring `Retry-After`), `completed` settles, `failed` settles as a
  422 provider error (Skael answers a failed enrichment with 422 on some
  reads and 200 on others; both measured 2026-12-26). Async is the only
  mode in which the read carries the receipt: the synchronous answer
  omits `credits_cost`.
- **Billing**: one credit pool `default` ("Skael credits", €1 = 1,000).
  Every endpoint is a leaf `PER_UNIT` in `CREDIT` units. Provider-level
  `usage.evidence` counts `credits_cost` and `usage.consolidate` claims it
  and plucks it from the payload, so a free miss (empty search page,
  unknown company) settles zero. Estimates are the OpenAPI `x-credits`
  ceilings: search 10, autocomplete 1, get_company 10, verify_email 3.
- **Provider-level fixture chains** (synthetic, shaped on a live drill on
  2026-12-26 with a Skael key): search found / empty, autocomplete,
  company found / not found, verify, failed-200, failed-422, a
  rate-limited read, a submit validation error, a 401, an idempotent
  replay.
- **connectors/ids.lock.json**: the 4 ids above.
- **openspec/changes/add-connector-skael**: this proposal. No
  `design.md`: no schema, engine or compiler change, no new Unit.

## Capabilities

- `skael-connector`.

## Non-goals

- Bundesanzeiger publications and financials
  (`list_company_publications`, `get_publication`,
  `get_company_financials`), company documents, owners and UBO: each can
  follow in its own change.
- Skael's lead, social, job-board and pipeline endpoints.
- Webhook mode (`callback_url`) and batches.

## Impact

New connector tree. No schema, engine or compiler change:
`ENGINE_VERSION` unchanged, no new preset, no new hook, no new category
leaf (`company-enrichment` and `people-enrichment` exist).
