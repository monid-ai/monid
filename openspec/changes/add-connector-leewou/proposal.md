# Proposal: add-connector-leewou

## Why

Agents keep getting asked to find influencers: creators in a niche and a
country, with a real audience, at a known price, and a way to contact
them. The catalog has raw social-platform readers (a profile, a post, its
comments), but nothing that searches creators by who they are and who
follows them, and nothing that returns the audience behind an account:
where the followers live, their age and gender, how many are real.

Leewou is an influencer data API over Instagram, TikTok and YouTube. It
searches an index of creators with filters on the creator, their content
and their audience, returns a creator's full report (stats, growth,
estimated pricing, sponsored posts, lookalikes, and the audience
breakdown with its credibility) and their public contacts, and runs the
analyses brands plan campaigns with: audience overlap, the creators
behind a list of emails, reach estimates, purchase intent in comments,
and brand collaborations.

It is a mechanical fit: one base URL, bearer auth, strict JSON bodies,
and a receipt on every billed answer (`X-Credits-Charged` on a sync
call, `credits_charged` on a finished job). No engine change is needed.

## What Changes

- **connectors/leewou**: 16 endpoints against `https://api.leewou.com/v1`,
  bearer auth with an `lw_live_` key.
  - Sync, billed: `POST /creators/search`, `/creators/report`,
    `/creators/contacts`.
  - Jobs, billed: `POST /creators/audience-overlap`,
    `/creators/email-lookup`, `/creators/reach-estimate`,
    `/creators/purchase-intent`, `/brands/collaborations`, each polled at
    `GET /jobs/{id}` inside the run.
  - Free: `GET /creators/lookup` and the seven dictionaries
    (`/dictionaries/locations`, `interests`, `languages`, `brands`,
    `topics`, `categories`, `hashtags`) that turn names into the ids and
    tags the search filters take.
- **Leewou's receipt settles every run** (design D2). The provider's sync
  `lifecycle.start` relays `X-Credits-Charged` into state (the cloro
  pattern); the shared job lifecycle puts the finished job's
  `credits_charged` in the same field. The provider's `usage.evidence`
  counts it as `CREDIT` units and its `usage.consolidate` claims it and
  plucks `credits_charged` out of a job's output (the orbit pattern), so a
  zero receipt settles zero.
- **The def states Leewou's rate card.** Every billed endpoint is a leaf
  `PER_UNIT` in `CREDIT` units at 1 Leewou credit each; each
  `usage.estimate` holds the published ceiling: search 1 per creator
  (the page size asked for, default 15), report 65, contacts 16,
  audience overlap 40 per creator, email lookup 4 per email, reach
  estimate 10, purchase intent 150, brand collaborations 20. Rate card:
  the `**Cost:**` line of each operation at https://api.leewou.com/docs,
  checked 2026-12-09.
- **One job lifecycle** for the five analyses, in
  `connectors/leewou/schema/job-lifecycle.ts` (design D3-D6): the submit
  sends `Prefer: respond-async` and `Idempotency-Key: {runId}:submit`, the
  poll follows `Retry-After`, a status read lost in transit or answering
  408, 429 or 5xx keeps polling, a submit lost in transit, answered
  `409 conflict` or answered by a gateway (502, 504, or a 408 or 5xx
  without Leewou's error envelope) is sent again under the same key (at
  most 10 times), a re-sent submit settles a finished job on its answer,
  a job that fails settles as a synthesized error, and a reused job
  settles zero.
- **Faithful mirrors.** Each `schema/inputs.ts` mirrors Leewou's OpenAPI
  3.1 request (https://api.leewou.com/v1/openapi.json) as a strict object,
  because Leewou answers `400 invalid_request` to any unknown field or
  query parameter. Brand collaborations takes exactly one of `brand` or
  `creator`: a union of two arms, each omitting the other field.
- **Errors.** A provider `output.fromError` digests Leewou's
  `{error: {type, code, message, param, details, request_id}}` into
  `{message, code?, raw}`.
- **Fixtures recorded live** on 2026-12-09 for every endpoint (35 chains:
  happy, zero-receipt, reused, failed and provider-error), plus eight
  synthetic chains. Private individuals are pseudonymized (design D9).
- **Category**: a new `influencers` leaf in `connectors/categories.ts`.
- **`shared/testing/fixtures.ts`**: `x-reused-job` joins
  `RECORDED_RES_HEADERS` (design D5), in its own commit, the cloro
  precedent for `x-credits-charged`.

## Capabilities

- `leewou-connector`.

## Non-goals

- `/v1/live/*` (raw posts, comments, transcripts, hashtag and audio
  feeds): the catalog already carries raw social-platform readers.
- `/v1/creators/profile` and `/v1/creators/report/pdf`: the report
  carries the profile and every number the PDF shows.
- Lists, exports and `/v1/account/*`: they act on the operator's Leewou
  workspace, which every caller of the key shares.
- `GET /v1/jobs/{id}` as a catalog endpoint: the job lifecycle polls it
  inside the run, so one run returns the finished analysis.
- No dollar conversion in the doc: Leewou's price per credit depends on
  the plan or pack, so the pool is Leewou credits and the conversion is
  the broker card's job.

## Impact

New connector tree, 16 new ids in `connectors/ids.lock.json`, one new
category leaf, one new recorded response header. No new `Unit`, preset
or hook, and no compiler or engine change.
