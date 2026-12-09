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
  on `https://api.jobpostingsapi.com`) + 4 synchronous GET endpoints:
  - `jobpostingsapi#v1/jobs/search` (`GET /v1/jobs/search`) — `$0.0015` per
    call returning at least one job posting (`$.data.length > 0`).
  - `jobpostingsapi#v1/jobs/detail` (`GET /v1/jobs/{id}`) — `$0.0010` per
    resolved job posting record (`$.data.id` non-empty).
  - `jobpostingsapi#v1/companies/jobs` (`GET /v1/companies/{slug}/jobs`) —
    `$0.0015` per call returning at least one active company posting
    (`$.data.length > 0`).
  - `jobpostingsapi#v1/tools/ats-detector` (`GET /v1/tools/ats-detector`) —
    `$0.0010` per positive ATS board detection (`$.data.detected === true`).
- **Empty results & errors are free** — HTTP 200 responses carrying zero
  matching records (`data: []`, `data: null`, or `data.detected: false`)
  settle `RESULT: 0` (`$0`), and all non-2xx responses settle as provider
  errors with zero usage and a normalized `{message, error_code?, raw}`
  digest.
- **Strict input mirrors & recorded fixtures** — `.strict()` Zod schemas
  mirroring the published OpenAPI parameters, plus trimmed real production
  fixtures (`happy`, `empty`, and `provider-error`) and replay/schema-gate
  tests.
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
