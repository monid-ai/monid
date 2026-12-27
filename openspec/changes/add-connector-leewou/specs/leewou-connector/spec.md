# leewou-connector (delta)

## ADDED Requirements

### Requirement: Leewou provider definition with the receipt meter
The Leewou provider SHALL declare name `leewou`, `request.baseUrl`
`https://api.leewou.com/v1`, auth `presets.auth.bearer()`, timeouts 60 s
request / 90 s run, credit pool `default` ("Leewou credits"), a sync
`lifecycle.start` that relays the response and puts a valid non-negative
integer `X-Credits-Charged` header into `state.data.creditsCharged`, a
`usage.evidence` that counts that value as the billed doc's unit, a
`usage.consolidate` that claims it and plucks `credits_charged` out of the
output, and an `output.fromError` that digests
`{error: {type, code, message, param, details, request_id}}` into
`{message, code?, raw}`.

#### Scenario: The receipt settles a sync call
- **WHEN** `leewou#creators/search` returns a 2-creator page with
  `X-Credits-Charged: 2`
- **THEN** usage is `{credits: {default: 2}, evidence: {CREDIT: 2}}` and
  the output is the response body unchanged

#### Scenario: A zero receipt settles zero
- **WHEN** `leewou#creators/search` returns an empty page with
  `X-Credits-Charged: 0`
- **THEN** usage is `{credits: {}, evidence: {CREDIT: 0}}`

#### Scenario: Free endpoints bill nothing
- **WHEN** `leewou#creators/lookup` or any `leewou#dictionaries/*` endpoint
  returns 200
- **THEN** usage is `{credits: {}, evidence: {}}`

#### Scenario: Vendor non-2xx is zero-billed data
- **WHEN** any endpoint receives a 4xx (e.g. `401 invalid_api_key`,
  `404 creator_not_found`, `400 invalid_filter`)
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is `{message, code, raw}`

### Requirement: Each billed endpoint states Leewou's rate card as its ceiling
Each billed endpoint SHALL declare a leaf `PER_UNIT` model in `CREDIT`
units consuming 1 Leewou credit, and a `usage.estimate` holding Leewou's
published cost: search the page size asked for (default 15), report 65,
contacts 16, audience overlap 40 per creator, email lookup 4 per email,
reach estimate 10, purchase intent 150, brand collaborations 20.

#### Scenario: Search ceiling
- **WHEN** `leewou#creators/search` is estimated without `page_size`
- **THEN** credits are `{default: 15}`

#### Scenario: Overlap ceiling
- **WHEN** `leewou#creators/audience-overlap` is estimated for 3 creators
- **THEN** credits are `{default: 120}`

### Requirement: Jobs run to completion inside one run
The five job endpoints SHALL submit with `Prefer: respond-async` and
`Idempotency-Key: {runId}:submit`, poll `GET /v1/jobs/{id}` at the pace of
`Retry-After`, keep polling when a status read is lost in transit or
answers 408, 429 or 5xx, and settle on the finished job's
`credits_charged`.

#### Scenario: A job completes on a later poll
- **WHEN** `leewou#creators/reach-estimate` answers 202, then a processing
  read, then a completed job with `credits_charged: 10`
- **THEN** usage is `{credits: {default: 10}, evidence: {CREDIT: 10}}` and
  the output is the job without `credits_charged`

#### Scenario: A transient status read
- **WHEN** one status read answers `503 temporarily_unavailable`
- **THEN** the run keeps polling and settles the finished job's receipt

#### Scenario: A failed job
- **WHEN** a status read answers 200 with `status: "failed"` and
  `error.code` `not_enough_creators`
- **THEN** `httpStatus` is 422, `providerHttpStatus` is 200,
  `isProviderError` is true, usage is `{credits: {}, evidence: {}}`, and
  the output's `code` is `not_enough_creators`

### Requirement: A reused job is free
A submit answered with `X-Reused-Job: true` SHALL settle zero, whatever
charge the job's own body states.

#### Scenario: A finished job is reused
- **WHEN** the submit answers 200 with a completed job,
  `X-Reused-Job: true` and `credits_charged: 0`
- **THEN** usage is `{credits: {}, evidence: {CREDIT: 0}}`

#### Scenario: A finished reused job states a charge
- **WHEN** the submit answers 200 with a completed job,
  `X-Reused-Job: true` and `credits_charged: 80`
- **THEN** usage is `{credits: {}, evidence: {CREDIT: 0}}`

#### Scenario: A running job is reused
- **WHEN** the submit answers 202 with `X-Reused-Job: true` and the poll
  later reads the job completed with `credits_charged: 80`
- **THEN** usage is `{credits: {}, evidence: {CREDIT: 0}}`

#### Scenario: A re-sent submit is replayed as reused
- **WHEN** the submit meets its own key still running (`409 conflict`),
  the poll re-sends it, Leewou replays a 202 with
  `X-Reused-Job: true`, and the job is later read completed with
  `credits_charged: 80`
- **THEN** usage is `{credits: {}, evidence: {CREDIT: 0}}`

### Requirement: Inputs mirror the OpenAPI requests
Every `schema/inputs.ts` SHALL mirror its OpenAPI 3.1 request as a strict
object, because Leewou rejects unknown fields and query parameters.
Brand collaborations SHALL take exactly one of `brand` or `creator`.

#### Scenario: Unknown fields are rejected before the wire
- **WHEN** `leewou#creators/search` runs with `exclude_saved`,
  `exclude_hidden`, or `page_size` 51
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

#### Scenario: Exactly one direction
- **WHEN** `leewou#brands/collaborations` runs with both `brand` and
  `creator`, or with neither
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

### Requirement: Search ignores the operator workspace's hidden creators
Every `leewou#creators/search` request SHALL carry `exclude_hidden: false`,
set by the endpoint and never by the caller.

#### Scenario: The wire turns hiding off
- **WHEN** `leewou#creators/search` runs with any valid input
- **THEN** the request body sent to Leewou has `exclude_hidden: false`

### Requirement: An unanswered submit is sent again by the run itself
A job submit lost in transit, answered `409 conflict` with or without
`Retry-After`, or answered by a gateway (a 502 or 504, or a 408 or 5xx
without Leewou's `{error: {code}}` envelope) SHALL keep the run open, and
the poll SHALL send the same submit again under the same
`Idempotency-Key` until Leewou names the job. Leewou's own error answer
to the first submit SHALL be relayed as data at once. The 10th re-send
still unanswered SHALL settle as zero-billed data, so a run sends at
most 11 submits. A re-sent submit's 2xx SHALL settle like the first
send's: a finished job at once with its receipt (0 when reused) and no
status read, one still processing read after `Retry-After`.

#### Scenario: The first attempt is still being accepted
- **WHEN** the submit answers 409 `conflict` with `Retry-After: 2`, the
  re-sent submit answers 202 with the job, and the next poll reads it
  completed with `credits_charged: 80`
- **THEN** usage is `{credits: {default: 80}, evidence: {CREDIT: 80}}`

#### Scenario: The 409 carries no Retry-After
- **WHEN** the submit answers 409 `conflict` without `Retry-After`, the
  re-sent submit answers 202 with the job, and the next poll reads it
  completed with `credits_charged: 80`
- **THEN** usage is `{credits: {default: 80}, evidence: {CREDIT: 80}}`

#### Scenario: The key stays stuck
- **WHEN** the submit and 10 re-sends all answer 409 `conflict` with
  `Retry-After`
- **THEN** the run settles 409 as a provider error with zero usage

#### Scenario: The key was used with a different body
- **WHEN** the submit and 10 re-sends all answer 409 `conflict` without
  `Retry-After`
- **THEN** the run settles 409 as a provider error with zero usage

#### Scenario: A gateway answers the submit
- **WHEN** the submit is answered 502, 504, or 503 without Leewou's error
  envelope, the re-sent submit answers 202 with the job, and the next poll
  reads it completed with `credits_charged: 80`
- **THEN** usage is `{credits: {default: 80}, evidence: {CREDIT: 80}}`

#### Scenario: Leewou refuses the submit itself
- **WHEN** the submit answers 503 with Leewou's error envelope
  (`temporarily_unavailable`)
- **THEN** the run sends one POST and settles 503 as a provider error with
  zero usage

#### Scenario: A re-sent submit replays a finished job
- **WHEN** the submit is lost in transit and the re-sent submit answers 200
  with the job completed and `credits_charged: 20`
- **THEN** the run sends two POSTs and no status read, and usage is
  `{credits: {default: 20}, evidence: {CREDIT: 20}}`

#### Scenario: A re-sent submit replays a finished reused job
- **WHEN** the submit is lost in transit and the re-sent submit answers 200
  with the job completed and `X-Reused-Job: true`
- **THEN** the run sends two POSTs and no status read, and usage is
  `{credits: {}, evidence: {CREDIT: 0}}`

#### Scenario: A re-sent submit names a job still processing
- **WHEN** the submit is lost in transit and the re-sent submit answers 202
  with `Retry-After: 7`
- **THEN** the job is read 7 seconds later

#### Scenario: A status read is lost in transit
- **WHEN** the submit answers 202 with the job, the first status read is
  lost in transit, and the next reads it completed with
  `credits_charged: 80`
- **THEN** the run waits 15 seconds after the lost read and usage is
  `{credits: {default: 80}, evidence: {CREDIT: 80}}`

### Requirement: Shared fns intern
The auth inject, the error digest, the evidence and the claim SHALL intern
to one fnTable entry each across the 16 docs; the sync relay SHALL be one
entry across the 11 sync docs, and the job submit and poll one entry each
across the 5 job docs.

#### Scenario: One entry per shared fn
- **WHEN** the bundle is compiled
- **THEN** each of those fns has one key across the docs that use it
