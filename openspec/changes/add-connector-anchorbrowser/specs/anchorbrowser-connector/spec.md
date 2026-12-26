# anchorbrowser-connector (delta)

## ADDED Requirements

### Requirement: Anchor Browser provider definition
The anchorbrowser provider SHALL declare name `anchorbrowser`,
`request.baseUrl` `https://api.anchorbrowser.io/v1`, auth
`presets.auth.header("anchor-api-key")`, one credit pool `default`
("Anchor credits"), no provider-level `usage.model` and no provider-level
`usage.consolidate`. Its `fromError` SHALL read the message from
`$.error` when it is a string, else `$.error.message`, else `$.message`.

#### Scenario: A vendor error is data
- **WHEN** Web Unlocker answers 422 `{"error":"Could not resolve host"}`
- **THEN** the run completes as HTTP 422, `isProviderError` true, usage
  `{credits: {}, evidence: {}}`, and the message is
  "Could not resolve host"

### Requirement: Web Unlocker endpoint
The connector SHALL provide `POST /v1/tools/fetch/webpage` as
`anchorbrowser#tools/fetch/webpage` in `web-scraping`, with body `url`
(http or https, required) and `options.return_partial_on_timeout`
(boolean, optional), timeouts 150 s / 160 s, and a PER_CALL model of
0.00095 Anchor credit.

#### Scenario: A page comes back
- **WHEN** the endpoint is called with `url: "https://example.com"` and
  Anchor answers 200 `text/html`
- **THEN** the output is the HTML string and usage is
  `{credits: {default: 0.00095}, evidence: {CALL: 1}}`

### Requirement: Perform Web Task owns its browser
The connector SHALL provide `POST /v1/tools/perform-web-task` as
`anchorbrowser#tools/perform-web-task` in `agents`. Its lifecycle SHALL
create a session with recording off, `max_duration` 15 and `idle_timeout`
2, submit the caller's task into it with `sessionId` and `async: true`, and
end that session whenever the run reaches a terminal state, is rejected
or fails at the transport after the session exists, or is stopped. When the
submit is rejected or fails, `start` SHALL make three attempts to end the
session, then complete with the rejected status or rethrow the transport
failure. If every attempt fails, a rejected (non-2xx)
submit attached no task, so the 2 minute idle timeout ends the browser; a
submit lost at the transport may have been accepted, so a running task can
keep the browser up until its 15 minute `max_duration`. A
polled run SHALL NOT complete until Anchor confirms the session ended (2xx, or 404 for
already ended), and a billed run SHALL NOT complete until the ended
session's `credits_used` and `duration` are read; a failure of either,
whether an error status or a transport failure, keeps the run alive and is
retried on the next tick. Once the workflow has been seen COMPLETED, a
later status read that is not COMPLETED SHALL NOT end the run as an error;
the run keeps waiting to settle. `stop` SHALL retry the session end up to three
times and report UNRESOLVED when Anchor never confirms it. The body SHALL be strict, so
`model`, `agent`, `provider`, `human_intervention` and any other unknown
field are refused rather than forwarded. The output SHALL NOT carry the
session id, a CDP URL or a live-view URL.

#### Scenario: A task completes
- **WHEN** the workflow status reaches `COMPLETED`
- **THEN** the lifecycle ends the session, then reads it, and completes
  with HTTP 200, output `{status, result, browser_seconds}`, and usage
  credits equal to the session's `credits_used`

#### Scenario: The agent runs out of steps
- **WHEN** the workflow completes with `result.status` "error"
- **THEN** the run completes with HTTP 200 and settles the session's
  `credits_used`, because Anchor bills the steps taken

#### Scenario: The workflow fails
- **WHEN** the workflow status is `FAILED`
- **THEN** the session is ended and the run completes as a synthesized
  HTTP 500 with the vendor's `error` message, settling at zero

#### Scenario: No browser can be created
- **WHEN** session creation answers 429 (browser limit) or 402
- **THEN** the run completes with that status and no further call is made

#### Scenario: The task submit is rejected
- **WHEN** session creation succeeds and the task submit answers non-2xx,
  or fails at the transport
- **THEN** up to three session ends are attempted; a rejected submit then
  completes with that status and a transport failure propagates as an
  error, whether or not an end was confirmed. If all three fail, the
  browser ends by its idle timeout (rejected submit) or its 15 minute
  `max_duration` (submit lost at the transport)

#### Scenario: Ending the session or reading its receipt fails
- **WHEN** the terminal DELETE or the receipt read answers 503 or fails at
  the transport
- **THEN** the run stays RUNNING and the next tick retries, then settles on
  the receipt

#### Scenario: A completed run meets a later status error
- **WHEN** the workflow was COMPLETED, the receipt read failed, and the next
  status read answers 401
- **THEN** the run stays RUNNING, reads COMPLETED again and settles on the
  receipt

#### Scenario: A stopped run cannot confirm the session ended
- **WHEN** every one of three session ends fails during `stop`
- **THEN** stop reports UNRESOLVED naming the session

#### Scenario: A price or tenancy control is sent
- **WHEN** the body carries `model`, `agent`, `provider`,
  `human_intervention` or `sessionId`
- **THEN** the run fails INVALID_INPUT

### Requirement: Web task usage
The web task model SHALL be COMPOSITE: `browser` PER_CALL 0.01,
`ai_step` PER_UNIT `RESULT` 0.05, `browser_time` PER_UNIT `SECOND` at
0.05 / 3600. `max_steps` SHALL be required, an integer from 1 to 120. The
estimate SHALL count `max_steps + 1` steps and 900 seconds. Evidence SHALL
count `$.result.steps` and `$.browser_seconds`. Consolidate SHALL pluck
`$.credits_used` as the vendor's claim.

#### Scenario: Estimate
- **WHEN** a task with `max_steps: 5` is estimated
- **THEN** evidence is `{ai_step: 6, browser_time: 900, browser: 1}` and
  credits are 0.3225

#### Scenario: Missing or out-of-range step cap
- **WHEN** `max_steps` is absent, 0 or 121
- **THEN** the run fails INVALID_INPUT
