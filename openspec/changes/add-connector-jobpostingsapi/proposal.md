# Proposal: add-connector-jobpostingsapi

## Why

[JobPostings API](https://jobpostingsapi.com) indexes active job postings
across 434 Applicant Tracking Systems and corporate career portals
(Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Rippling, Personio,
Teamtailor, Oracle Recruiting Cloud, and direct employer boards) with
normalized locations, remote/hybrid flags, seniority levels, extracted skills,
annualized USD compensation bounds, and direct employer apply URLs. Adding
`jobpostingsapi` expands the `jobs` and `company-enrichment` categories with
four fast synchronous GET endpoints for job discovery, job detail lookup,
company hiring activity, and ATS career-board detection.

## What Changes

- **connectors/jobpostingsapi** — provider (`presets.auth.header("x-api-key")`
  on `https://api.jobpostingsapi.com`) + 4 synchronous GET endpoints, billed in
  the vendor's native **JobPostings credits** pool (`credits: { default:
  { label: "JobPostings credits" } }`; tariff
  <https://jobpostingsapi.com/pricing>, verified 2026-12-10):
  - `jobpostingsapi#v1/jobs/search` (`GET /v1/jobs/search`) — `1` credit per
    returned job (`$.data` length; `0` on `data: []`); `limit` required at the
    endpoint binding (`estimate = limit`, D25).
  - `jobpostingsapi#v1/jobs/detail` (`GET /v1/jobs/{id}`) — `1` credit per
    resolved job record (`$.data.id` non-empty).
  - `jobpostingsapi#v1/companies/jobs` (`GET /v1/companies/{slug}/jobs`) —
    `COMPOSITE`: `jobs` = `1` credit per returned job, plus
    `refresh_minimum_topup` that lifts the draw to the `5`-credit minimum only
    when `refresh=true` returns at least one job (empty results stay `0`).
  - `jobpostingsapi#v1/tools/ats-detector` (`GET /v1/tools/ats-detector`) —
    `FREE` (`0` credits on every HTTP 200).
  USD conversion ($1.50/1k on the $9 Indie PAYG pack down to $0.25/1k on Scale
  Sync) is reference context for the broker rate card; no USD price is
  hard-coded in the provider pool.
- **Empty results & errors are free** — HTTP 200 responses carrying zero
  matching records (`data: []`) draw `0` credits, and all non-2xx responses
  settle as provider errors with zero usage and a normalized
  `{message, error_code?, raw}` digest.
- **Strict input mirrors & recorded fixtures** — `.strict()` Zod schemas
  mirroring the published OpenAPI parameters (including `remote`, `title`,
  `state`, `experience_level`, `category`, `skill`, `has_salary`,
  `posted_after`, and hyphenated `employment_type` on search; `remote` on
  company jobs), trimmed real production fixtures plus two synthetic
  `refresh=true` replays, provider-level bundle/rate-card tests, and
  endpoint-local `endpoint.test.ts` files (replay, schema gate with `page: 1`
  near twins, and gated live shape tests).
- **openspec/changes/add-connector-jobpostingsapi** — this proposal; no
  `design.md` (no schema, engine, or Unit contract changes).

## Capabilities

- `jobpostingsapi-connector`.

## Non-goals

- Incremental polling streams (`/v1/feeds/new`, `/v1/feeds/updated`,
  `/v1/feeds/closed`), directory metadata (`/v1/sources`, `/v1/taxonomy/*`),
  and account/feedback endpoints (`/v1/me`, `/v1/feedback`).

## Impact

New connector tree + `connectors/ids.lock.json` update only; no schema,
engine, or compiler changes.
