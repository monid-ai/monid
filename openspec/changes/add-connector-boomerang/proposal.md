# Proposal: add-connector-boomerang

## Why

Boomerang (theboomerang.co) sells B2B lead data through a public REST API
(`https://app.theboomerang.co/api/v1`, Bearer `bm_` keys): LinkedIn person and
company profile enrichment, work-email finding and mobile-number finding, each
charged per record FOUND (a miss is free). Its single lookups are already
agent-shaped — one input, one record — and every finished lookup reports its
own charge (`creditsUsed`), so the connector needs no schema or engine change:
it is the clay enrichment shape (submit + poll) with a vendor meter, like
firecrawl's. Profiles list at USD 0.005 per found record.

## What Changes

- **connectors/boomerang** — 5 endpoints on one path (`POST /requests/single`,
  hence a declared `endpoint` per doc), all inheriting the provider's bearer
  auth, timeouts (request 60 s / run 600 s / poll 10 s), one credit pool
  (`default`, US dollars — Boomerang's credit IS a list dollar) and the
  lifecycle:
  - `/linkedin/profile` 0.005, `/linkedin/company` 0.005, `/email/find`
    0.005, `/email/find-from-linkedin` 0.01, `/phone/find` 0.1 — USD per
    record found, PER_UNIT·RESULT, evidence `found > 0`.
  - The two email docs widen the run to 30 min / poll 30 s: addresses are
    verified against mail servers (p50 ~80 s, long tail ~20 min).
  - Each doc's `input.toRequest` pins Boomerang's job selectors (`type`,
    `options.entity`/`profilesUrlKind`/`tier`/`inputKind`) with
    `utils.json.merge`; the caller sends only Boomerang's own data fields.
- **The lifecycle lives on the provider**: `start` submits with
  `Idempotency-Key: monid-<runId>` (Boomerang replays a repeated key for 24 h
  — 200 + the same id, nothing charged twice; a repeat racing the first
  submit gets 409 `IDEMPOTENCY_IN_PROGRESS`, thrown as retriable); `poll`
  reads `GET /api/v1/requests/{id}` until `Completed` (hit or miss) or
  `Issue` (a failed lookup, synthesized 502, zero-billed). No `stop`: a
  submitted lookup cannot be cancelled.
- **Vendor meter** (D27): provider `usage.consolidate` plucks `creditsUsed`;
  the same motion drops the account holder's storage links (`outputUrl`,
  `outputJsonUrl`, `outputUrlExpiresAt`). Provider `output.fromResponse`
  omits Boomerang's pipeline bookkeeping inside records (internal order and
  request ids, queue timings).
- **Fixtures**: four real hit recordings (2026-12-04, production), normalized
  (request id → `REQ1`, urls bound, storage links replaced; emails scrubbed by
  `record`); the phone hit is synthetic so no real number is committed;
  miss / Issue / rejected-submit / in-progress chains are shared.

## Capabilities

- `boomerang-connector`.

## Non-goals

- Not ported: bulk CSV enrichment (`POST /requests`, multipart upload),
  Sales Navigator / Apollo / Crunchbase / follower exports (minimum 100
  records, hours to fulfil), the Google Maps scraper (minimum 100 places),
  keyword monitoring, mailbox and domain management (subscriptions, not
  lookups), the Email Finder Waterfall tier (a follow-up doc), and account
  routes (`/me`, `/credits`, `/pricing`).
- No `wait: true` mode: Boomerang can hold a response up to 300 s, but email
  lookups outlive it, so every doc uses the async protocol uniformly.
- No new category leaves: `people-enrichment`, `company-enrichment` and
  `linkedin` already exist.
- No drift suite: the meter is reported on every run, so a drifted rate
  surfaces as `usage.mismatch`; Boomerang's list prices are also published,
  unauthenticated, at `GET /api/v1/pricing`.
