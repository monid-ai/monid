# Proposal: add-connector-jobspipe

## Why

Hiring is one of the clearest signals an agent can read about a company —
what it is building, where, at what level, with which technologies — and
job postings are scattered across dozens of boards and career sites in
dozens of shapes. JobsPipe collects them from 60+ job boards, applicant
tracking systems and public employment services, deduplicates and
normalizes them into one schema, and sells access per posting, plus the
companies behind them, labour-market insights, US WARN layoff notices,
contact lookups and job-application helpers.

Monid already serves JobsPipe in production (monid-services, the
`add-jobspipe-provider` change). This connector is that integration on the
connector standard: the same 38 endpoints, the same rate card, the same
settlement on JobsPipe's own receipt, and the same rule that nothing
JobsPipe says about Monid's account reaches a caller. The first review
round of this PR ported 4 endpoints on the October card; it is superseded
here (design D1).

## What Changes

- **connectors/jobspipe** — 38 synchronous endpoints against
  `https://api.jobspipe.dev/v1`, bearer auth, one pool of JobsPipe credits,
  90 s timeouts:
  - jobs (6): search by filters, agentic search, plan a search (free),
    hiring companies, aggregate, export estimate (free);
  - companies and technologies (12): company page, summary (free),
    changes, lookup, suggest (free), search, a company's technologies, the
    technologies list, one technology, resolve (free), stack scan,
    layoffs;
  - insights (11): occupations, one occupation, compensation, top skills,
    trending skills by occupation and by industry, industries, a skill's
    trend, AI exposure, coverage by source, salary benchmark;
  - contacts (4): work email, phone, verify addresses, people;
  - apply (5): liveness (free), form, coverage (free), queue, answers.
- **Settlement on the receipt** (D5). `consolidate` claims the credits
  JobsPipe says it charged (`metadata.credits_charged`, a top-level
  `credits_charged`, or the `X-Credits-Charged` header kept in lifecycle
  state); each endpoint's `evidence` counts the same receipt in its unit
  and falls back to the documented card rule, logged `receipt_missing`,
  when no receipt came. A job, company or notice already returned to the
  account this calendar month is free; so is a cached contact lookup.
- **Neutral refusals** (D7). A provider-level `lifecycle.start` answers
  401 / 402 / 403, and a 503 from the contact lookups, as 503
  `provider_unavailable` with the vendor status kept; every 429 answers a
  neutral body with the wait in seconds.
- **Account data stripped** (D8). The receipts, Monid's balance and
  allowance and which rows the account had already paid for never reach
  the caller; the contact lookups lose their per-item credits and cache
  flags.
- **Page limits on the wire** (D4). The paged endpoints send the limit
  their hold reads, so JobsPipe can never charge more rows than the hold
  covers.
- New category leaf `compensation` (pay data) in `connectors/categories.ts`.

## Capabilities

- `jobspipe-connector`.

## Non-goals

- `POST /apply/profile/from-cv` (a CV file uploaded as base64): the
  transport sends text only, so 38 of production's 39 endpoints are here.
- The monitors (`/v1/monitors*`), not in production either.
- Host settings, not part of the connector (design D10): per-workspace
  rate limits and the contact lookups' daily caps, workspace-only access
  (no x402 or MPP), saving an output over 256 KB as an artifact, and the
  balance probe (`GET /v1/account`).

## Impact

New connector tree, 38 ids in `connectors/ids.lock.json` (the first
round's 4 ids are gone), one new category leaf. No engine, shared, preset
or compiler change; `ENGINE_VERSION` does not move.
