# outbound-dev-connector (delta)

## ADDED Requirements

### Requirement: outbound.dev provider definition
The outbound-dev provider SHALL declare name `outbound-dev`,
`request.baseUrl` `https://api.outbound.dev/v1`, `presets.auth.bearer()` as
its `auth.inject`, and the single credit pool `default` ("US dollars"). It
SHALL declare a provider-level `output.fromError` that digests
`{error: {code, message, param}}` into `{message, code?, param?, raw}`. It
SHALL NOT declare a lifecycle: a provider-level `start` would replace
declarative execution on the eight endpoints that need none.

#### Scenario: The key travels as a Bearer token
- **WHEN** any endpoint sends a request with the key `ob_live_TESTKEY`
- **THEN** its `Authorization` header is `Bearer ob_live_TESTKEY`

#### Scenario: Vendor non-2xx is zero-billed data
- **WHEN** any endpoint receives `422`
  `{error: {code: "validation_failed", param: "filters", ...}}`
- **THEN** `isProviderError` is true, usage is `{credits: {}, evidence: {}}`,
  and the output carries `code`, `message` and `param` beside the raw
  envelope

#### Scenario: A refusal with no envelope still digests
- **WHEN** an endpoint receives `429` `{}` or `500` `{}`
- **THEN** the output is `{message: "outbound.dev API error", raw}` and
  usage is `{credits: {}, evidence: {}}`

### Requirement: The hosted listing's paths are kept under a renamed provider
The provider SHALL be named `outbound-dev`: the hosted catalog's slug,
`outbound.dev`, carries a dot a provider name cannot (design D1). The ten
endpoints the hosted catalog already serves SHALL keep their paths, so each
hosted id `outbound.dev#<path>` becomes `outbound-dev#<path>`:
`outbound-dev#people/search`, `outbound-dev#people/count`,
`outbound-dev#people/filters`, `outbound-dev#people/autocomplete`,
`outbound-dev#companies/search`, `outbound-dev#companies/count`,
`outbound-dev#companies/filters`, `outbound-dev#companies/autocomplete`,
`outbound-dev#companies/resolve` and `outbound-dev#companies/people`.

#### Scenario: The id set
- **WHEN** the catalog is compiled
- **THEN** the provider has exactly those ten ids plus
  `outbound-dev#people/enrich/email`, `outbound-dev#people/enrich/phone`,
  `outbound-dev#people/enrich/batch` and `outbound-dev#emails/verify`

#### Scenario: A hosted id is renamed, not kept
- **WHEN** the hosted listing's `outbound.dev#people/search` is looked up
  here
- **THEN** it is `outbound-dev#people/search`: the path is the same and the
  provider half has changed

### Requirement: Searches bill the rows they return
`outbound-dev#people/search`, `outbound-dev#companies/search` and
`outbound-dev#companies/people` SHALL each price a leaf `PER_UNIT` in
`RESULT` units at 0.001 dollars, with evidence counting the rows in `data`,
and estimate the page size: `limit`, defaulting to 10, 25 and 10. Each
SHALL remove `savedProfile`, `savedBy`, `linkedinConnectedAccountIds`,
`linkedinInvitationSentAccountIds`, `isSaved` and `custom_data` from its
output, at any depth, in one `output.fromResponse` shared by the three
(design D5).

#### Scenario: A page of two rows bills two
- **WHEN** a search page returns two rows
- **THEN** usage is `{credits: {default: 0.002}, evidence: {RESULT: 2}}`

#### Scenario: A company nothing matches is free
- **WHEN** `outbound-dev#companies/people` answers `200` with
  `status: "not_found"` and an empty `data`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}` and
  `isProviderError` is false

#### Scenario: A row carries the workspace's own fields
- **WHEN** a search page returns two rows carrying `isSaved`,
  `savedProfile` or `custom_data`, on the row or on a company nested in it
- **THEN** the output carries none of the six fields at any depth, what
  else the page returned (`filters`, `pagination`, a `company`'s other
  fields) is unchanged, and two rows are billed

### Requirement: One enrichment route, two lookup endpoints
`outbound-dev#people/enrich/email` and `outbound-dev#people/enrich/phone`
SHALL both send `POST /people/enrich`. The email endpoint SHALL send no
`find`; the phone endpoint SHALL add `find: "phone"` in `input.toRequest`.
Neither SHALL accept `find` or `personId` from the caller. Both SHALL drop
`personId` from the output. Both, and `outbound-dev#emails/verify`, SHALL
send their one request from a single-shot `lifecycle.start` carrying
`Idempotency-Key: {runId}:call`, one fn shared by the three. That start
SHALL fail the attempt on `409` `idempotency_in_progress` and end the run
as data on any other answer.

#### Scenario: The phone lookup states its kind
- **WHEN** the phone endpoint is called with a `linkedinUrl`
- **THEN** the request body is that `linkedinUrl` with `find: "phone"`

#### Scenario: A retried start does not pay twice
- **WHEN** a lookup's start is sent twice for one run
- **THEN** both requests carry the same `Idempotency-Key`

#### Scenario: A call meets its own earlier attempt
- **WHEN** a lookup or a verification answers `409`
  `idempotency_in_progress`
- **THEN** the attempt fails (retriable) and nothing settles

#### Scenario: Another 409 is an answer
- **WHEN** a lookup answers `409` `enrichment_in_progress`
- **THEN** the run ends as zero-billed provider-error data

### Requirement: A lookup bills what `found` holds, by who found it
Each lookup SHALL price a `COMPOSITE` of two metered lines: for an email
`email_found_package` at 0.02 and `email_found_waterfall` at 0.05; for a
phone number `phone_found_package` at 0.05 and `phone_found_waterfall` at
0.10. Evidence SHALL read `found.<kind>.foundBy`. The estimate SHALL be one
value on the waterfall line when `providers` is `waterfall`, else on the
package line.

#### Scenario: A package find
- **WHEN** an email lookup answers `found.email.foundBy: "package"`
- **THEN** usage is `{credits: {default: 0.02}, evidence:
  {email_found_package: 1, email_found_waterfall: 0}}`

#### Scenario: A miss
- **WHEN** a lookup answers with an empty `found`
- **THEN** usage carries no credits and both lines count zero

#### Scenario: Listed is not charged
- **WHEN** a lookup answers an address in `emails` and an empty `found`
- **THEN** usage carries no credits: the evidence reads `found` alone

### Requirement: A single paid call settles at the charge outbound.dev states
The single-shot start of `outbound-dev#people/enrich/email`,
`outbound-dev#people/enrich/phone` and `outbound-dev#emails/verify` SHALL
keep the answer's `X-Charged-Usd` header in lifecycle state when it is a
decimal amount, and an endpoint-level `usage.consolidate`, one fn shared by
the three, SHALL claim it (design D3). A zero, a missing header and a
malformed one SHALL leave the derived fold to settle.

#### Scenario: The stated charge and the pinned line agree
- **WHEN** an email lookup answers `found.email.foundBy: "package"` with
  `X-Charged-Usd: 0.020000`
- **THEN** usage is `{credits: {default: 0.02}, evidence:
  {email_found_package: 1, email_found_waterfall: 0}}`, with no mismatch

#### Scenario: The stated charge differs from the pinned line
- **WHEN** the same answer carries `X-Charged-Usd: 0.030000`
- **THEN** usage credits are `{default: 0.03}` and
  `usage.mismatch.derived` is `{default: 0.02}`

#### Scenario: A replayed answer
- **WHEN** a retried start is answered with the first answer again and
  `X-Charged-Usd: 0.000000`
- **THEN** the zero is pruned and usage credits are the fold's,
  `{default: 0.02}`

#### Scenario: No usable header
- **WHEN** the answer carries no `X-Charged-Usd`, or one that is not a
  decimal amount
- **THEN** usage credits are the fold's

### Requirement: Verification bills a verdict
`outbound-dev#emails/verify` SHALL price a leaf `PER_UNIT` in `RESULT`
units at 0.01 dollars, with evidence counting 1 for `valid`, `invalid` or
`risky` and 0 for `unknown`.

#### Scenario: An unknown verdict is free
- **WHEN** a verification answers `status: "unknown"`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: One run returns a finished count
`outbound-dev#people/count` and `outbound-dev#companies/count` SHALL repeat
a `202 pending` request until it answers `200 ready`. A `filters` count
SHALL repeat its own request and keep no state. A `query` count SHALL
repeat with the `filters` its first answer returned, never the `query`,
and SHALL carry that answer's `unresolvedCriteria` and
`closestCompanyMatches` to the final output. A repeat answering `429` SHALL
hold the run open for what its `Retry-After` asks, at least 15 seconds and
at most 60; any other non-2xx SHALL end it as data. The first repeat SHALL
come after 5 seconds and each later one after 15 or more (design D4),
because every repeat spends a call of the organization's shared count
limit. Both SHALL be `FREE`, and SHALL share one `start` and one `poll`.

#### Scenario: A new query count
- **WHEN** a `query` count answers `202`, `202`, then `200 ready`
- **THEN** the output carries the total and the first answer's
  `unresolvedCriteria`, and the repeats sent the returned `filters`, never
  the `query`

#### Scenario: A slow count is repeated sparingly
- **WHEN** a count answers `202` three times, then `200 ready`
- **THEN** the waits between the four requests are 5, 15 and 15 seconds

#### Scenario: A refused repeat does not come back sooner
- **WHEN** a count's repeats answer `429` with `Retry-After: 1` until the
  3-minute budget ends
- **THEN** each wait after the first is 15 seconds and the run has made 14
  requests

### Requirement: One run returns a finished bulk enrichment
`outbound-dev#people/enrich/batch` SHALL submit with
`Idempotency-Key: {runId}:submit`, waiting 125 seconds for the answer, then
read `GET /v1/jobs/{jobId}` until the job's `status` is no longer
`running`. Its request timeout SHALL be 130 seconds, covering the submit,
and each job read and cancel SHALL ask for 30 seconds. A submit answering `409` `idempotency_in_progress`, `408` or a
`5xx` other than `503`, or failing in transit, SHALL keep the run `RUNNING`
with no job id and `stage: "submit"`, and the poll SHALL send the same
submit again under the same key, 60 seconds later and then every 300, until
a `202` names the job (design D2). A `429` or a `503` on a submit sent
again SHALL wait the same way. Any other non-202 SHALL end the run as data.
A stop on that stage SHALL return `UNRESOLVED` and send nothing. A read
answering `408`, `429` or any `5xx`, or failing in transit, SHALL hold the
run open. It SHALL price a `COMPOSITE` of the four lookup
lines, with evidence reading the job's `units` and `usage.consolidate`
claiming `chargedUsd` and removing it from the output. Evidence SHALL count
nothing when `chargedUsd` is zero.

#### Scenario: A finished job
- **WHEN** a job ends `succeeded` with `units`
  `[{email_found_package: 1}, {phone_found_waterfall: 1}]` and
  `chargedUsd: "0.120000"`
- **THEN** usage credits are `{default: 0.12}` and `chargedUsd` is absent
  from the output

#### Scenario: A failed job settles what it found
- **WHEN** a job ends `failed` after finding one email from the package
- **THEN** usage credits are `{default: 0.02}`

#### Scenario: A job ended at no charge
- **WHEN** a job ends `failed` with `chargedUsd: "0.000000"` while its
  `units` still list three emails
- **THEN** usage carries no credits and every line counts zero

#### Scenario: A stopped run cancels the job
- **WHEN** the run is stopped while the job is `running`
- **THEN** the engine posts `/v1/jobs/{jobId}/cancel`, again while it is
  refused, reads the job up to eight times 15 seconds apart, and settles on
  the job once it has left `running`; a job still running after that is
  `UNRESOLVED`

#### Scenario: A stop call is lost in transit
- **WHEN** a cancel or a read fails in transit during the stop
- **THEN** the watch goes on, and a stop that never reads the job ended
  returns `UNRESOLVED` instead of throwing

#### Scenario: A submit fails on the vendor's side
- **WHEN** the submit answers `500`, or is lost in transit
- **THEN** the run stays `RUNNING` with no `externalRunId` and the next
  poll comes 60 seconds later: outbound.dev keeps the job before it asks
  for its start, so the job may run and charge

#### Scenario: A first submit is refused
- **WHEN** the first submit answers `429`, `402` or `503`
- **THEN** the run ends as zero-billed provider-error data

#### Scenario: The submit is sent again
- **WHEN** the poll runs on `stage: "submit"`
- **THEN** it sends the submit with the same `Idempotency-Key` and body; a
  `409` `idempotency_in_progress` keeps the run open for 300 seconds more,
  and a `202` is followed as the run's job, at the job's own cadence

#### Scenario: A submit sent again gets no clear answer
- **WHEN** a submit sent again answers `429`, `408`, `500` or `503`, or is
  lost in transit
- **THEN** the run stays on `stage: "submit"` and the next poll comes 300
  seconds later, whatever `Retry-After` it carried

#### Scenario: A submit sent again is refused
- **WHEN** a submit sent again answers `402`, or a `409` other than
  `idempotency_in_progress`
- **THEN** the run ends as zero-billed provider-error data

#### Scenario: A submit is never answered
- **WHEN** every submit answers `500` at once until the 30-minute budget
  ends
- **THEN** eight submits were sent under one key, and the run times out
  with its stop `UNRESOLVED`

#### Scenario: A run is stopped before a job is named
- **WHEN** the run is stopped on `stage: "submit"`
- **THEN** the stop returns `UNRESOLVED`, naming the submit's
  `Idempotency-Key`, and sends no request

#### Scenario: A job read is lost in transit
- **WHEN** a read of the job fails in transit
- **THEN** the run stays `RUNNING`, and the next read settles the job

#### Scenario: A host sizes its calls from the doc
- **WHEN** a host limits each start and poll to the doc's request timeout
- **THEN** that limit is 130 seconds, no call the endpoint makes asks for
  more, and the submit asks for 125
