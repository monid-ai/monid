# boomerang-connector (delta)

## ADDED Requirements

### Requirement: Boomerang provider with the vendor meter and a shared async lifecycle
The boomerang provider SHALL declare name `boomerang`, `request.baseUrl`
`https://app.theboomerang.co/api/v1`, auth `presets.auth.bearer()`, timeouts
60 s request / 600 s run / 10 s poll, credit pool `default` ("US dollars"), a
provider-level `usage.consolidate` that plucks the vendor's `creditsUsed`
claim and drops `outputUrl`, `outputJsonUrl` and `outputUrlExpiresAt`, a
provider-level `output.fromResponse` that omits Boomerang's internal record
fields, and a provider-level `lifecycle.start` + `lifecycle.poll`. It SHALL
NOT declare `lifecycle.stop`.

#### Scenario: Claim wins and agrees on a hit
- **WHEN** a lookup completes with `found: 1` and `creditsUsed` equal to the
  doc's rate
- **THEN** usage is `{credits: {default: <rate>}, evidence: {RESULT: 1}}`
  with no `mismatch`, and `creditsUsed` is absent from the output

#### Scenario: A miss is a free success
- **WHEN** a lookup completes with `found: 0` and `creditsUsed: 0`
- **THEN** the run is a 200 with usage `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Nothing account-level reaches the buyer
- **WHEN** any completed lookup is returned
- **THEN** the output carries none of `outputUrl`, `outputJsonUrl`,
  `outputUrlExpiresAt`, `api_id`, `order_id`, `order_request_id`,
  `request_id`, `child_request_id`, `queue_wait_time`, `request_total_time`

### Requirement: Submit is idempotent per run
`lifecycle.start` SHALL send the doc's request with header
`Idempotency-Key: monid-<runId>`, return RUNNING with the answered `id` as
`externalRunId` on any 2xx, throw on 409 `IDEMPOTENCY_IN_PROGRESS`, and
return every other non-2xx as COMPLETED data.

#### Scenario: Header on the wire
- **WHEN** start runs with run id `RUN-1`
- **THEN** the submit carries `Idempotency-Key: monid-RUN-1` and
  `Authorization: Bearer <key>`

#### Scenario: Rejected submit
- **WHEN** the submit answers 401 `{error: {code: "INVALID_API_KEY"}}`
- **THEN** the run is a 401 provider error, zero usage, nothing polled

### Requirement: Poll settles on Boomerang's final statuses
`lifecycle.poll` SHALL GET `/api/v1/requests/{id}`, keep RUNNING on 429, 5xx
or any status other than `Completed`/`Issue`, complete on `Completed`, and
complete `Issue` as a synthesized 502.

#### Scenario: Issue is zero-billed
- **WHEN** the poll answers `status: "Issue"` with an `errorMessage`
- **THEN** the run is a 502 provider error with usage
  `{credits: {}, evidence: {}}` and the message relayed

### Requirement: Each doc pins its job and prices one record
Each of the five docs SHALL declare its `endpoint`, mirror only Boomerang's
own data fields (`.strict()`), pin `type` and its job `options` in
`input.toRequest`, and declare PER_UNIT·RESULT at its list rate with
`estimate` 1 and `evidence` `found > 0`.

#### Scenario: Wire bodies
- **WHEN** `boomerang#email/find-from-linkedin` runs with `{input: <url>}`
- **THEN** the submitted body is `{input, type:
  "enrichment.email-finder.single", options: {tier: "essential", inputKind:
  "linkedin-url"}}`

#### Scenario: Refused before the wire
- **WHEN** `boomerang#phone/find` is called without `options.region`
- **THEN** the run fails `INVALID_INPUT` and nothing is sent
