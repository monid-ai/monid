# anchorbrowser-connector (delta)

## ADDED Requirements

### Requirement: Anchor Browser provider definition
The anchorbrowser provider SHALL declare name `anchorbrowser`,
`request.baseUrl` `https://api.anchorbrowser.io/v1`, auth
`presets.auth.header("anchor-api-key")`, one credit pool `default`
("Anchor credits"), no provider-level `usage.model` and no provider-level
`usage.consolidate`. Its `fromError` SHALL read the message from
`$.error` when it is a string, else `$.error.message`, else `$.message`.
An answer about the operator's key or account SHALL NOT reach the caller:
for a missing or wrong key, "Insufficient credits balance", "Project cost
limit reached", "User is locked", the browser quota and the rate limits,
`fromError` SHALL answer `{code: "provider_unavailable", message}` with no
`raw`. Every other error SHALL pass through as `{message, raw}`.
`fromError` receives no HTTP status, so those answers SHALL be recognised
by Anchor's documented wording and, where a lifecycle knows the status, by
the status: the web task puts the status of every refusal in the body as
`refused`, `fromError` SHALL classify 401, 402, 403 and 429 there whatever
the wording, and `refused` SHALL NOT be part of the relayed `raw`.

#### Scenario: A vendor error about the call is data
- **WHEN** Web Unlocker answers 422 `{"error":"Could not resolve host"}`
- **THEN** the run completes as HTTP 422, `isProviderError` true, usage
  `{credits: {}, evidence: {}}`, and the message is
  "Could not resolve host"

#### Scenario: A vendor error about the operator stays private
- **WHEN** an endpoint answers 401 `{"error":"Invalid API Key"}`, 402
  `{"error":"Insufficient credits balance"}` or 429
  `{"error":"Project ID exceeded browser quota"}`
- **THEN** the run completes with that status at zero usage, and the
  output is `{code: "provider_unavailable", message}` with no `raw` and
  none of the vendor's words

### Requirement: Web Unlocker endpoint
The connector SHALL provide `POST /v1/tools/fetch/webpage` as
`anchorbrowser#tools/fetch/webpage` in `web-scraping`, with body `url`
(http or https, well formed, required) and
`options.return_partial_on_timeout`
(boolean, optional), timeouts 150 s / 160 s, and a PER_CALL model of
0.00095 Anchor credit. The body and `options` SHALL be strict, so a key
Anchor's page does not document is refused rather than forwarded.

#### Scenario: A page comes back
- **WHEN** the endpoint is called with `url: "https://example.com"` and
  Anchor answers 200 `text/html`
- **THEN** the output is the HTML string and usage is
  `{credits: {default: 0.00095}, evidence: {CALL: 1}}`

### Requirement: Perform Web Task owns its browser
The connector SHALL provide `POST /v1/tools/perform-web-task` as
`anchorbrowser#tools/perform-web-task` in `agents` and
`browser-automation`. Its lifecycle SHALL create a session with recording
off, `max_duration` 15 and `idle_timeout` 2, and submit the caller's task
into it with `sessionId` and `async: true`. The body SHALL be strict, so
`model`, `agent`, `provider`, `human_intervention`, `secret_values`, `tags`
and any other unknown field are refused rather than forwarded. The output
SHALL NOT carry the session id, a CDP URL or a live-view URL.

#### Scenario: No browser can be created
- **WHEN** session creation answers 429 (browser limit) or 402
- **THEN** the run completes with that status at zero usage and no further
  call is made

#### Scenario: The task submit is refused
- **WHEN** session creation succeeds and the task submit answers a 4xx
  other than 408
- **THEN** up to three session ends are attempted and the run completes
  with the submit's status at zero usage. If all three fail, the run stays
  RUNNING with that status in its state, the poll keeps ending the session,
  and once Anchor confirms the end the run completes with that status at
  zero usage

#### Scenario: The task submit is refused for the operator's key, account or limit
- **WHEN** session creation succeeds and the task submit answers 401, 402,
  403 or 429, in Anchor's documented words or in any other
- **THEN** the run completes with that status at zero usage and the output
  is `{code: "provider_unavailable", message}` with no `raw`, whether the
  session end is confirmed at once, on a later tick or in `stop`

#### Scenario: A refusal names the session
- **WHEN** the task submit answers 410
  `{"error":"Session <id> is not running","code":410}`
- **THEN** the run completes with 410 at zero usage, and the output carries
  the connector's own words and not the session id

#### Scenario: A price, tenancy or secrecy control is sent
- **WHEN** the body carries `model`, `agent`, `provider`,
  `human_intervention`, `secret_values`, `tags` or `sessionId`, or the
  input carries a `sessionId` query parameter
- **THEN** the run fails INVALID_INPUT

### Requirement: Every run that used a browser settles on its receipt
Anchor charges per session: the ended session's `credits_used` covers the
browser, its time, its data transfer and every AI step taken in it, whether
or not the task finished. Once the task was sent, every way the run can end
SHALL end the session, read the ended session's `credits_used`, `duration`
and `steps`, and complete with HTTP 200, output
`{status, result, browser_seconds, billed_steps}` and usage credits equal to
`credits_used`:

- the workflow status is `COMPLETED`: `status` "COMPLETED" and the
  workflow's own `result`;
- the workflow status is any other terminal status, or the status read
  answers a non-2xx other than 408, 429, 500, 502, 503 and 504: `status`
  "FAILED" and `result` `{status: "error", result, error}` with the reason;
- the submit got no verdict: it was not answered, was answered without a
  workflow id, or was answered 408 or 5xx, which a hop in front of Anchor
  can send after the task was accepted. `start` SHALL end the session once
  and return RUNNING instead of failing as retriable or completing at zero,
  since Anchor may have accepted the task and a retry would start it a
  second time; the poll then completes with `status` "FAILED";
- the run is stopped: `stop` SHALL end the session, read its receipt and
  return a COMPLETED outcome with `status` "STOPPED". When the workflow had
  already been seen COMPLETED, `status` SHALL be "COMPLETED" and `stop`
  SHALL read the status once more for the agent's `result`; the run state
  holds ids and billing signals, never the answer. When the poll had
  already found the run over without an answer (the workflow failed, its
  status could not be read, or the submit was never answered), `status`
  SHALL be "FAILED", as the poll would have answered.

A run SHALL NOT complete until Anchor confirms the session ended (2xx, or
404 for a session it no longer knows) and the receipt is final: a receipt
that cannot be read, or whose session still reads "running", SHALL keep the
run alive and be read again on the next tick. The tick that finds a run over
SHALL end the session at once. A tick of a run that is already over SHALL
end the session before it reads anything else, and SHALL return without
reading the status while Anchor has not confirmed the end, so a status read
that errors or hangs cannot hold the end up. The confirmation
SHALL be kept in the run state, so a later tick and a later `stop` only read
the receipt and a later failed end cannot hold up a receipt that is
readable. The receipt SHALL be read on the tick the end is confirmed, also
when the task's answer is not readable on that tick, and its
`credits_used`, `duration` and `steps` SHALL be kept in the run state, so a
later tick or `stop` settles on them without reading the session again.
Once the workflow has been seen COMPLETED, a later status read
that is not COMPLETED SHALL NOT replace the agent's result with a failure:
the run reads the status again on up to twelve ticks, counted once the
session has ended, and then settles on the receipt with a `result` that says
the answer could not be read again. The run state holds ids and billing
signals, so the answer itself is never kept there. A run that was already
over without an answer SHALL NOT wait for one: when a later status read says
nothing new, it settles on the receipt with `status` "FAILED". `stop` SHALL try the session end and the
receipt read up to four times and report UNRESOLVED when Anchor never
confirms the end or the receipt stays unread.

#### Scenario: A task completes
- **WHEN** the workflow status reaches `COMPLETED`
- **THEN** the lifecycle ends the session, then reads it, and completes
  with HTTP 200, `status` "COMPLETED", and usage credits equal to the
  session's `credits_used`

#### Scenario: The agent runs out of steps
- **WHEN** the workflow completes with `result.status` "error"
- **THEN** the run completes with HTTP 200 and settles the session's
  `credits_used`, because Anchor bills the steps taken

#### Scenario: The browser ends under the agent
- **WHEN** the session ends while the agent works (Anchor's 15 minute cap,
  its idle timeout) and the workflow completes with `result.status` "error"
  and no `result.steps`
- **THEN** the run completes with HTTP 200, settles the session's
  `credits_used`, and counts the session's own `steps` as evidence

#### Scenario: The workflow fails
- **WHEN** the workflow status is `FAILED`
- **THEN** the session is ended and read, and the run completes with HTTP
  200, `status` "FAILED", the vendor's `error` as the reason, and usage
  credits equal to the session's `credits_used`

#### Scenario: The submit gets no verdict
- **WHEN** session creation succeeds and the task submit fails at the
  transport, answers 503, or answers 200 without a workflow id
- **THEN** `start` ends the session and returns RUNNING, the submit is not
  sent again, and the poll reads the session's receipt (ending the session
  first when `start` could not confirm the end) and completes with HTTP 200
  and `status` "FAILED"

#### Scenario: A failed run waits for nothing but its receipt
- **WHEN** the workflow read FAILED, the session ended, the receipt read
  failed, and the next status read fails at the transport
- **THEN** that tick reads the receipt and completes with HTTP 200 and
  `status` "FAILED", without waiting for the status to be readable again

#### Scenario: A run is stopped
- **WHEN** a running task is stopped
- **THEN** stop ends the session, reads its receipt and returns a
  COMPLETED outcome with `status` "STOPPED" and usage credits equal to the
  session's `credits_used`

#### Scenario: Ending the session or reading its receipt fails
- **WHEN** the terminal DELETE or the receipt read answers 503 or fails at
  the transport, or the receipt still reads "running"
- **THEN** the run stays RUNNING and the next tick retries, then settles on
  the receipt

#### Scenario: A completed run meets a later status error
- **WHEN** the workflow was COMPLETED, the receipt read failed, and the next
  status read answers 401
- **THEN** that tick reads the receipt and keeps it, the run stays RUNNING,
  reads COMPLETED again and settles on the kept receipt with the agent's
  result

#### Scenario: The session end fails and the status read errors next
- **WHEN** the workflow was COMPLETED, ending the session answered 503, and
  the next status read answers 401 or 503
- **THEN** that tick ends the session before it reads the status, and the
  tick after reads COMPLETED again and settles on the receipt

#### Scenario: The session end is late and the status stays unreadable
- **WHEN** the workflow was COMPLETED, ending the session fails on three
  ticks, and every later status read answers 404
- **THEN** the ticks that only retry the end read no status, and the run
  settles on the receipt after twelve status reads that follow the
  confirmed end

#### Scenario: A completed run whose status stays unreadable
- **WHEN** the workflow was COMPLETED, the receipt read failed, and every
  later status read answers 404
- **THEN** the next tick reads the receipt and keeps it, the run reads the
  status again on twelve ticks, and then completes with HTTP 200, `status`
  "COMPLETED", a `result` that says the answer could not be read again, and
  usage credits equal to the session's `credits_used`

#### Scenario: A confirmed end is not sent again
- **WHEN** the session end was confirmed and the receipt read then fails, or
  the run is then stopped
- **THEN** the next tick, or the stop, reads the receipt without ending the
  session a second time

#### Scenario: A failed run is stopped before it settled
- **WHEN** the workflow read FAILED, ending the session failed, and the run
  is then stopped
- **THEN** stop ends the session, reads its receipt and returns a COMPLETED
  outcome with `status` "FAILED" and usage credits equal to the session's
  `credits_used`

#### Scenario: A stop reads a receipt that is not final
- **WHEN** a run is stopped, the session ends, the first receipt read still
  reads "running" with `credits_used` "0.00000" and the second answers 503
- **THEN** stop settles on neither, reads again without ending the session
  a second time, and returns a COMPLETED outcome with the final receipt's
  `credits_used`

#### Scenario: A refused task is stopped before its browser ended
- **WHEN** the task submit was refused, `start` could not confirm the
  session end, and the run is stopped
- **THEN** stop ends the session and returns a COMPLETED outcome with the
  refusal's status at zero usage, without reading a receipt

#### Scenario: A stopped run cannot be settled
- **WHEN** every session end fails during `stop`, or the session ends and
  every receipt read fails
- **THEN** stop reports UNRESOLVED naming the session, and when the end was
  confirmed it returns that in the run state, so a later stop only reads
  the receipt

### Requirement: Web task usage
The web task model SHALL be COMPOSITE: `browser` PER_CALL 0.01,
`ai_step` PER_UNIT `RESULT` 0.05, `browser_time` PER_UNIT `SECOND` at
0.05 / 3600. `max_steps` SHALL be required, an integer from 1 to 120, and
SHALL keep a description in the compiled doc. The estimate SHALL count
`max_steps + 1` steps and 900 seconds. Evidence SHALL count
`$.billed_steps` (the session's `steps`) and `$.browser_seconds`.
Consolidate SHALL pluck `$.credits_used` as the vendor's claim. Data
transfer (0.2 credit per GB without the Anchor proxy) is billed through the
claim and is not in the estimate: no response reports bytes to count.

#### Scenario: Estimate
- **WHEN** a task with `max_steps: 5` is estimated
- **THEN** evidence is `{ai_step: 6, browser_time: 900, browser: 1}` and
  credits are 0.3225

#### Scenario: Missing or out-of-range step cap
- **WHEN** `max_steps` is absent, 0 or 121
- **THEN** the run fails INVALID_INPUT
