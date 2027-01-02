# clearcote-connector (delta)

## ADDED Requirements

### Requirement: One run endpoint, bearer auth, a micro-euro pool
The provider SHALL declare base URL `https://www.clearcotelabs.com/api/v1`,
`presets.auth.bearer()`, one credit pool `default` ("ClearCote
micro-euros"), a `consolidate` that claims `costEur.total` in micro-euros,
and a `fromError`. The only endpoint SHALL be `POST /runs`.

#### Scenario: The compiled catalog
- **WHEN** the bundle compiles
- **THEN** exactly `clearcote#runs` exists, with `request.url =
  https://www.clearcotelabs.com/api/v1/runs`, method POST, category
  `web-scraping`, a start/poll/stop lifecycle, and it is in
  `connectors/ids.lock.json`

#### Scenario: The wire
- **WHEN** the endpoint runs
- **THEN** the validated body is sent, with `maxSteps` 40 when the caller
  left it out, with `Authorization: Bearer
  <key>` and nothing in the URL

### Requirement: A run is billed exactly when ClearCote billed it
`poll` SHALL keep the run RUNNING while its status is `queued`, `running`
or `waiting_for_human`, and while the status lookup answers 429 or 5xx.
An ended run SHALL settle as 200 when it `succeeded` or its
`costEur.total` is above zero, and otherwise as a synthesized 504
(`expired`) or 502 (anything else) with `providerHttpStatus` 200.

#### Scenario: Succeeded
- **WHEN** the run succeeds with `costEur.total` 0.000248
- **THEN** the result is 200 with the projected run, credits `{default:
  248}` and evidence `{CREDIT: 248}`

#### Scenario: Failed but billed
- **WHEN** the run ends `failed` (result `blocked` or `budget`) with
  `costEur.total` above zero
- **THEN** the result is 200 with the run, billed at that total

#### Scenario: Never billed
- **WHEN** the run ends `expired`, or `failed` with no result and
  `costEur.total` 0
- **THEN** the result is a provider error (504 or 502), the message says
  why, and usage is zero

#### Scenario: Refusals
- **WHEN** the create answers 400, 401 or 503, or the lookup answers 404
- **THEN** the status and body are relayed as a provider error with zero
  usage, shaped `{message, code?, retryAfterSec?, raw}`

#### Scenario: A lookup that fails for now
- **WHEN** the lookup answers 429 or any 5xx, 503 included
- **THEN** the run stays RUNNING and is polled again after 15 seconds

#### Scenario: Stopped
- **WHEN** a run is stopped
- **THEN** it is cancelled and read until it ends, and settles by the same
  rule as a polled run; one that has not ended after seven attempts, with
  a five-second pause after each attempt but the last, is UNRESOLVED (30
  seconds of pauses, plus the calls themselves: each request times out
  after five seconds, and resolving credentials comes on top)

#### Scenario: The estimate
- **WHEN** a run is estimated with `maxGb` 0.02 and no `maxSteps`
- **THEN** it holds 40,000 micro-euros (20,000 for traffic, 20,000 for 40
  steps)

### Requirement: Gateway-unsafe options never reach the wire
The body schema SHALL be strict, SHALL require `task` and `maxGb`, and
SHALL NOT accept `profile`, `secrets`, `proxy`, `handoff`, `keepAlive`,
`record`, `worker` or `version`.

#### Scenario: A shared profile is refused
- **WHEN** a caller sends `profile: "someone-elses"`
- **THEN** the input is rejected (INVALID_INPUT) before any request
