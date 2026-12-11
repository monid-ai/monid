# Proposal: add-connector-hirepulse

## Why

[HirePulse](https://gethirepulse.xyz) sells company hiring signals to
agents. One company domain goes in. HirePulse finds the company's public
job board across ATS vendors (Greenhouse, Lever, Ashby, Workable,
Recruitee, SmartRecruiters and others), removes duplicate postings, and
returns a 0-100 hiring-intent score with open roles, recent postings,
functions and technologies. Submitted by the vendor. It adds a
hiring-signal source to the company-enrichment and jobs categories.

## What Changes

- **connectors/hirepulse**: provider (`presets.auth.bearer()` on
  `https://api.gethirepulse.xyz/v1`) and 1 endpoint, `company-intent`
  (`POST /company-intent`, body `{domain}`).
  - **Billing.** `company-intent` is leaf `PER_UNIT` on `Unit.RESULT` at
    0.01 of the `default` pool, which is US dollars. The rate card is the
    `x-payment-info` price on `POST /v1/company-intent` in
    https://api.gethirepulse.xyz/openapi.json (fixed, USD 0.010000,
    verified 2026-12-11).
  - **Free answers.** Evidence counts 1 RESULT only when the response's
    top-level `status` is `ok`. The other documented statuses
    (`no_open_jobs`, `unreachable`, `not_found`) are free, and
    HirePulse charges nothing for them either.
  - **Errors.** The vendor's RFC 9457 problem JSON is normalised by
    provider-level `output.fromError`, which reads `detail`, then `code`.
- **Shared schema**: `schema/domain.ts`, a bare-hostname `domain` field
  (regex, 3-253 characters). It lives at provider level so that later
  HirePulse endpoints with the same input can share it.
- **Endpoint fixtures**: recorded happy (`ramp.com`), recorded
  `not_found` (`neverssl.com`) and recorded 401 envelope.
- **openspec/changes/add-connector-hirepulse**: this proposal. There is
  no `design.md`, because there is no schema, engine or contract change
  and no new Unit.

## Capabilities

- `hirepulse-connector`.

## Non-goals

- HirePulse's other routes (`company-profile`, `ats-jobs`, `tech-stack`,
  `google-ads`, `extract-contacts`, batch and watch flows). This PR is a
  1-endpoint first stack; `company-profile` follows once its price is
  final.
- The x402 payment rail. The connector uses the bearer credit key only.

## Impact

New connector tree only. No schema, engine or compiler changes, so the
version stays the same.
