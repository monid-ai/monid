# heygen-connector (delta)

## ADDED Requirements

### Requirement: HeyGen provider definition with one dollar pool and no meter
The heygen provider SHALL declare name `heygen`, `request.baseUrl`
`https://api.heygen.com`, auth `presets.auth.header("X-Api-Key")`,
timeouts 60 s request / 120 s run, and a provider-level `usage.credits`
declaring the ONE pool the key draws (`default`, "US dollars"). It SHALL
declare NO `usage.consolidate` and NO provider-level lifecycle. It SHALL
declare a provider-level `output.fromResponse` that returns the object
under `data` when the 2xx body has one, and the body unchanged otherwise.

#### Scenario: A single result is unwrapped
- **WHEN** `heygen#text-to-speech` settles 200 with `{data: {audio_url, duration}}`
- **THEN** the output is `{audio_url, duration}`

#### Scenario: The voice list keeps its envelope
- **WHEN** `heygen#voices` settles 200 with `{data: [...], has_more: true, next_token: "tok-2"}`
- **THEN** the output is that body unchanged

### Requirement: Ten endpoints under v1's identities
The connector SHALL provide exactly these endpoint ids, each pinned with
`endpoint:`: `heygen#v1/video/heygen-video-1-t2v`,
`heygen#v1/video/heygen-video-1-i2v`, `heygen#v1/video/heygen-video-1-r2v`,
`heygen#text-to-speech`, `heygen#speech-to-speech`, `heygen#voices`,
`heygen#voices/get`, `heygen#voices/clone`, `heygen#voices/delete` and
`heygen#v1/decision/heygen-decision-1`, and the resource `heygen/voice`.
Every endpoint SHALL declare a strict `queryParams` schema, empty on
every endpoint but `voices`.

#### Scenario: A stray query parameter is refused
- **WHEN** any heygen endpoint is run with `queryParams: {type: "private"}`
- **THEN** the run fails `INVALID_INPUT` and no request is sent

### Requirement: HeyGen Video runs through submit and poll
The three video endpoints SHALL share one `lifecycle.start` and one
`lifecycle.poll`, with timeouts 30 s request / 1,800 s run / 10 s poll and
no `stop`. Each binding SHALL default the vendor constants `model`
(`heygen-video-1`) and `mode`, require `resolution`, and default
`duration` to 5. The start SHALL send the validated body with
`Idempotency-Key: {runId}:submit`, relay a non-2xx as data unless the
submit is left unanswered (see "A keyed request left unanswered"), and
keep HeyGen's `video_id` as `externalRunId`. The poll SHALL read
`GET /v3/models/videos/{video_id}` and: settle 200 with HeyGen's envelope
on `completed`; settle a synthesized 500 with `providerHttpStatus: 200`
and the job on `failed` or `cancelled`; keep polling on any other status
and on a 408, 429 or 5xx of the read; relay any other non-2xx as data.
After a 408, 429 or 5xx read that carries a `Retry-After` of a positive
number of seconds, the next poll SHALL wait that long, no less than 1
second and no more than 120. A 429 without a usable `Retry-After` SHALL
wait 30 seconds; a 408 or 5xx without one keeps the 10-second cadence.

#### Scenario: The wire body names the constants
- **WHEN** `heygen#v1/video/heygen-video-1-t2v` starts with `{prompt, resolution: "480p"}` under run id `run-7f3c`
- **THEN** the request body is `{prompt, resolution: "480p", model: "heygen-video-1", mode: "text_to_video", duration: 5}` and the header `Idempotency-Key` is `run-7f3c:submit`

#### Scenario: A failed job bills nothing
- **WHEN** the job read returns `status: "failed"`
- **THEN** the run settles `httpStatus: 500`, `providerHttpStatus: 200`, `usage` `{credits: {}, evidence: {}}`

#### Scenario: A failed read does not end the run
- **WHEN** the job read answers 503, then 200 `completed` with `duration: 8`
- **THEN** the run settles 200 with evidence for 8 seconds

#### Scenario: A rate-limited read waits out the stated cooldown
- **WHEN** the job read answers 429 with `Retry-After: 45`, then 429 with `Retry-After: 600`, then 429 with no `Retry-After`
- **THEN** the next polls are due after 45, 120 and 30 seconds, and the run still follows the same `video_id`

### Requirement: A keyed request left unanswered
A request sent with an `Idempotency-Key` may run, and be billed, without
its answer arriving. The connector SHALL NOT settle such a run while the
request may still be running.

The video start SHALL treat a submit that fails in transit, or that
answers 409 with `error.code: "request_in_progress"`, as unanswered: it
SHALL return `RUNNING` with `state.stage: "submit"` and no
`externalRunId`. While the state says so, the poll SHALL send the same
submit again with the same `Idempotency-Key` instead of reading a job. A
2xx naming a `video_id` SHALL replace the state with that `externalRunId`
(and no `stage`); a 2xx naming none SHALL throw non-retriably. A repeat
that fails in transit or answers 408, 429, any 5xx, or that 409 SHALL
keep waiting. Any other answer, to the first submit or to a repeat, SHALL
settle the run with it as data.

The voice gate's start SHALL treat a `speech-to-speech` request that
fails in transit, answers 503, answers 504, or answers 409
`request_in_progress` the same way: `RUNNING` with `state.stage:
"submit"`. `speech-to-speech` SHALL declare a `lifecycle.poll` that, in
that state, sends the same request again with `Idempotency-Key:
{runId}:sts` and no second voice read; a repeat that fails in transit or
answers 408, 429, any 5xx, or that 409 SHALL keep waiting, and any other
answer SHALL settle the run (a 2xx on its `data.duration`). The poll
SHALL throw non-retriably in any other state. `text-to-speech`, which has
no key, SHALL NOT be left open: a request that fails in transit fails the
attempt.

`voices/clone` SHALL treat a clone request that fails in transit, or that
answers 409 `request_in_progress`, the same way, and SHALL declare a
`lifecycle.poll` that, in that state, sends the same request with the
same body and `Idempotency-Key: {runId}:clone`; a repeat that fails in
transit or answers 408, 429, any 5xx, or that 409 SHALL keep waiting, and
any other answer SHALL settle the run, a 2xx provisioning the voice it
names. The poll SHALL throw non-retriably in any other state.

Every wait above SHALL be the answer's `Retry-After` in seconds, at least
one second and at most the run budget; without one it SHALL be 30
seconds for the video submit and `speech-to-speech`, and 10 seconds for
`voices/clone`. Each such start SHALL record the wait in
`state.data.waitedMs`, and each repeat SHALL add its own. A poll SHALL
NOT send a repeat when `timing.startRequestMs + timing.pollMsTotal +
state.data.waitedMs` comes within one second of the run budget (the
engine cut the wait short), nor when `timing.attempts` has reached the
cap (59 for the video submit, 19 for `speech-to-speech`, 11 for
`voices/clone`); it SHALL return `RUNNING` without a request instead, so
that the run ends at its budget.

#### Scenario: An in-flight video submit is sent again, not settled
- **WHEN** a video submit under run id `run-7f3c` answers 409 `request_in_progress` with `Retry-After: 5`, the repeat is lost in transit, and the next repeat answers 202 with a `video_id`
- **THEN** the start returns `RUNNING` with `stage: "submit"` due in 5 seconds, the first poll returns `RUNNING` due in 30 seconds, the second returns `RUNNING` with that `externalRunId` and no `stage`, and all three requests are `POST /v3/models/videos` with `Idempotency-Key: run-7f3c:submit` and the same body

#### Scenario: Any other answer to a submit ends the run
- **WHEN** a video submit, first or repeated, answers 400 or a 409 whose code is not `request_in_progress`
- **THEN** the run settles that status as provider data with zero usage

#### Scenario: A timed-out conversion is asked for again and billed once
- **WHEN** `speech-to-speech` answers 504, the repeat answers 409 `request_in_progress` with `Retry-After: 20`, and the next repeat answers 200 with `data.duration: 40.98`
- **THEN** the start returns `RUNNING` due in 30 seconds, the first poll `RUNNING` due in 20 seconds, the second settles 200 with `{credits: {default: 0.082}, evidence: {SECOND: 41}}`, every conversion request carries `Idempotency-Key: {runId}:sts`, and the voice is read at most once

#### Scenario: A first busy answer to a conversion waits
- **WHEN** `speech-to-speech` first answers 503 with `Retry-After: 7`
- **THEN** the start returns `RUNNING` with `stage: "submit"` due in 7 seconds

#### Scenario: A conversion never answered ends at the run budget
- **WHEN** every `speech-to-speech` request answers 409 `request_in_progress` with no `Retry-After`
- **THEN** 20 requests are sent, 30 seconds apart; the poll the engine calls after cutting the last wait sends nothing, and the run fails `TIMEOUT` after 600 seconds

#### Scenario: A short Retry-After does not raise the count
- **WHEN** every `speech-to-speech` request answers 409 `request_in_progress` with `Retry-After: 1`
- **THEN** 20 requests are sent, a second apart, and the run fails `TIMEOUT` after 600 seconds without another

#### Scenario: A wait the budget cuts short is not ended by a request
- **WHEN** a video submit answers 409 `request_in_progress` with `Retry-After: 1790`, and its repeat answers the same with `Retry-After: 30`
- **THEN** exactly two submits are sent and the run fails `TIMEOUT` after 30 minutes

#### Scenario: A clone left unanswered is recovered within the run
- **WHEN** a `voices/clone` request is lost in transit, the repeat answers 409 `request_in_progress` with `Retry-After: 2`, and the next repeat answers 202 with a `voice_id`
- **THEN** one `run()` settles 202 and provisions that voice once, after waits of 10 and 2 seconds, and all three requests carry the same body and `Idempotency-Key: {runId}:clone`; a 409 with any other code, first or repeated, settles 409 as data with nothing provisioned

### Requirement: Video billing per second by resolution
`text-to-video` and `image-to-video` SHALL share one COMPOSITE model of
four PER_UNIT SECOND lines, `every` 1: `480p_second` 0.02,
`768p_second` 0.035, `1080p_second` 0.075, `2k_second` 0.075, at any
clip length. A run SHALL count on the requested resolution's line. The
estimate SHALL count the requested `duration`, and 30 for `auto`. The
evidence SHALL count `data.duration` of the completed job, and 0 when it
is not a positive number.

`reference-to-video` SHALL declare a COMPOSITE of `480p_second` 0.025,
`768p_second` 0.05, `1080p_second` 0.08, `2k_second` 0.095 (SECOND) and
`reference_image` 0.04 (RESULT). Its estimate SHALL count the requested
`duration` (15 for `auto`) plus 15 when any reference video is passed,
and the reference images beyond two. Its evidence SHALL count
`data.duration` plus `data.input_video_duration` as reported, without
rounding either (the fold rounds the line's total up once), and the
request's reference images beyond two; a job reporting no seconds SHALL
count 0 on the seconds line and no image line.

#### Scenario: A clip past 15 seconds bills at the same rate
- **WHEN** `text-to-video` at 768p settles `data.duration: 16`
- **THEN** usage is `{credits: {default: 0.56}, evidence: {768p_second: 16}}`

#### Scenario: Reference seconds and extra images
- **WHEN** `reference-to-video` at 768p with three reference images settles `data.duration: 5, data.input_video_duration: 4.2`
- **THEN** usage is `{credits: {default: 0.54}, evidence: {768p_second: 9.2, reference_image: 1}}`

#### Scenario: Any reference video reserves the shared budget
- **WHEN** `reference-to-video` is estimated with `duration: 10` and one, or three, reference videos
- **THEN** the estimate counts 25 seconds either way

#### Scenario: A null duration bills zero
- **WHEN** a completed job carries `duration: null`
- **THEN** the run settles 200 with `usage` `{credits: {}, evidence: {<line>: 0}}`

### Requirement: The voice gate
`text-to-speech`, `speech-to-speech` and `voices/get` SHALL share one
`lifecycle.start` and declare a keyless binding to `heygen/voice` (`uses`
for the two speech endpoints, `reads` for the read). `voices/get` SHALL
take `voice_id` as a required path parameter and the two speech
endpoints in their body, and the start SHALL read it from the path on a
GET and from the body otherwise. The start SHALL ask the ownership
window for that `voice_id` first. When the workspace does not own it,
the start SHALL send exactly one `GET /v3/models/audio/voices/{voice_id}`
and SHALL NOT read the public voice list. A non-2xx answer to that read,
HeyGen's own 404 included, SHALL be relayed as data. A voice whose
`data.name` starts with `monid-`, or is exactly 26 characters of upper
case Crockford base32 (`[0-9A-HJKMNP-TV-Z]`), is a Monid clone; when it
is not owned the run SHALL settle `httpStatus: 404` with output
`{error: {code: "voice_not_found", message: "Voice not found."}}` and no
further request. A 2xx read whose `data.name` is missing, `null`, an
empty string or not a string SHALL settle that same 404, with no further
request. Any other name is a public voice: `voices/get` SHALL
answer with that read, and the two speech endpoints SHALL execute their
request and relay the answer, `speech-to-speech` with
`Idempotency-Key: {runId}:sts`, `text-to-speech` with no key. A
`speech-to-speech` request left unanswered is not relayed (see "A keyed
request left unanswered"). An owned voice skips the read: the endpoint's
request is executed directly.

#### Scenario: An owned voice costs no extra read
- **WHEN** a gated endpoint runs with a `voice_id` the workspace owns
- **THEN** exactly one request is sent, the endpoint's own

#### Scenario: A public voice costs one read by id
- **WHEN** a gated endpoint runs with a `voice_id` it does not own whose read shows `name: "Nadine - Calm & Gentle"`
- **THEN** `voices/get` sends that one read and answers with it, and a speech endpoint sends that read and then its own request

#### Scenario: Another workspace's clone does not exist
- **WHEN** a gated endpoint runs with a `voice_id` it does not own whose read shows `name: "monid-run-0002"`, a v1 ULID such as `01JF8ZQ4X5Y6W7V8T9S0R1Q2P3`, or `monid-voice`
- **THEN** the run settles 404 `voice_not_found`, `isProviderError: true`, zero usage, and the endpoint's own request is never sent

#### Scenario: Only the exact marks are a clone
- **WHEN** the read shows `Monid - Narrator`, `monid`, a lower case ULID, a ULID one character short or long, or one with a letter base32 leaves out
- **THEN** the voice is public and the call goes out

#### Scenario: A read without a name is refused
- **WHEN** a gated endpoint runs with a `voice_id` it does not own and the read answers 200 with `name` missing, `null`, `""` or a number
- **THEN** the run settles 404 `voice_not_found` with zero usage, and the endpoint's own request is never sent

#### Scenario: The id that is checked is the id that is sent
- **WHEN** a speech endpoint runs with another workspace's clone in `body.voice_id` and a public voice in `pathParams.voice_id`
- **THEN** the one read is of the body's id, the run settles 404 `voice_not_found`, and the endpoint's own request is never sent

#### Scenario: A voice HeyGen does not have
- **WHEN** the read answers 404
- **THEN** the run settles 404 with HeyGen's body and zero usage, and nothing else is sent

#### Scenario: A failed read is not a verdict
- **WHEN** the read answers 429
- **THEN** the run settles 429 with HeyGen's body and zero usage

### Requirement: Speech billing
`text-to-speech` SHALL bind `model` with default `heygen-voice-1`, time
out at 180 s request / 240 s run, and declare a COMPOSITE of
`voice_1_second` 0.00025 and `voice_1_turbo_second` 0.004/60 (SECOND,
`every` 1). The estimate SHALL count the Unicode code points of `text`,
the unit the schema's 5,000 limit counts, divided by 3 and rounded up,
and the evidence SHALL be `data.duration` rounded up, 0 when it is not a
positive number, each on the line of the selected model.
`speech-to-speech` SHALL time out at
180 s request / 600 s run / 30 s poll and declare PER_UNIT SECOND 0.002,
`every` 1, with estimate 300 and evidence `data.duration` rounded up, 0
when it is not a positive number.

#### Scenario: Seconds of speech on the selected model
- **WHEN** `text-to-speech` runs with `model: "heygen-voice-1-turbo"` and HeyGen answers `data.duration: 40.98`
- **THEN** usage is `{credits: {default: 41 x 0.004/60}, evidence: {voice_1_turbo_second: 41}}`

#### Scenario: Speech without a readable duration
- **WHEN** `text-to-speech` answers 200 with `data.duration: null`
- **THEN** usage is `{credits: {}, evidence: {voice_1_second: 0}}`

#### Scenario: A character outside the basic plane counts once
- **WHEN** `text-to-speech` is estimated with 5,000 repetitions of U+20BB7, each two UTF-16 units
- **THEN** the input is accepted and the estimate counts 5,000 characters, 1,667 seconds; 5,001 repetitions fail `INVALID_INPUT`

#### Scenario: Seconds, not minutes
- **WHEN** `speech-to-speech` settles `data.duration: 40.98`
- **THEN** usage is `{credits: {default: 0.082}, evidence: {SECOND: 41}}`

### Requirement: The public voice list is the only list
`voices` SHALL take `limit` (1-100) and `token` as optional query
parameters under a strict schema that has no `type`, and
`input.toRequest` SHALL add `type=public` to the query. It SHALL be FREE
and declarative.

#### Scenario: type is always public
- **WHEN** `voices` runs with `{queryParams: {limit: 1, token: "tok"}}`
- **THEN** the request is `GET /v3/models/audio/voices?limit=1&token=tok&type=public`

#### Scenario: type cannot be supplied
- **WHEN** `voices` runs with `{queryParams: {type: "private"}}`
- **THEN** the run fails `INVALID_INPUT` and no request is sent

### Requirement: Cloned voices are owned resources
The connector SHALL define the resource `heygen/voice` with data
`{name}`, the free monthly card, `lifecycle.verify` (404 or
`data.status: "FAILED"` inactive; any other non-2xx throws) and
`lifecycle.release` (`DELETE`; 2xx, 404 and 410 conclude; anything else
throws).

`voices/clone` SHALL take the mirror of HeyGen's instant-voice request
without `mode` and `name`, plus a required `name` of 1-100 characters at
the binding. Its start SHALL send the body without that `name`, with
`mode: "instant"`, `name` set to `monid-` followed by the run id, and
`Idempotency-Key: {runId}:clone`, and keep the run open on a request lost
in transit or a 409 `request_in_progress` (see "A keyed request left
unanswered"). On a 2xx, first or repeated, it SHALL provision
`{resource: "heygen/voice", externalId: <voice_id>, identifier: <name>,
data: {name}}`, throw when the 2xx carries no voice id, and output
`{voice_id, name}` with the caller's name.

`voices/delete` SHALL take `voice_id` as a required path parameter,
declare a keyed `releases` binding on `$.pathParams.voice_id`, send
nothing upstream, and settle 200 with
`{voice_id, status: "release_scheduled", note}`.

#### Scenario: The caller's label stays out of the shared workspace
- **WHEN** `voices/clone` starts with `name: "Brand narrator (English)"` under run id `run-7f3c`
- **THEN** the request body carries `name: "monid-run-7f3c"` and `mode: "instant"`, and the provision seed carries `data: {name: "Brand narrator (English)"}`

#### Scenario: Deleting marks the release
- **WHEN** `voices/delete` runs with an owned `voice_id`
- **THEN** no request is sent and the run reports `resources.releases: [{resource: "heygen/voice", externalId: <voice_id>}]`

#### Scenario: A voice that is not the caller's cannot be deleted
- **WHEN** `voices/delete` runs with a `voice_id` the workspace does not own
- **THEN** the run settles 404 and reports no release

### Requirement: HeyGen Decision per input token
`v1/decision/heygen-decision-1` SHALL be declarative, bind `model` with
default `heygen-decision-1-turbo`, and declare a COMPOSITE of
`turbo_token` 0.00000009 and `quality_token` 0.00000014 (TOKEN, `every`
1). Evidence SHALL count `data.usage.input_tokens` on the line of the
selected model, and 0 when it is not a positive number. The estimate
SHALL sum, per question, its reads (1 for `noul`; 3 for `choice` and
`score`, 0 when they have a single option or level) times the smaller of
262,144 and 256 + the UTF-8 bytes of the serialized state, question name
and question + 1,700 per image + 45,000 per video + 25,000 per audio
clip. The input schema SHALL enforce 1-400 questions, question names of
at most 256 characters without a colon, a newline or edge whitespace,
1-255 choice options, 1-10 non-empty score levels, and at most 100
images, 10 videos and 10 audio clips, each a URL asset.

#### Scenario: The receipt is the bill
- **WHEN** the default model settles `data.usage.input_tokens: 3681`
- **THEN** usage is `{credits: {default: 0.00033129}, evidence: {turbo_token: 3681}}`

#### Scenario: The model is always named
- **WHEN** a body omits `model`
- **THEN** the request body carries `model: "heygen-decision-1-turbo"`

#### Scenario: A fixed answer holds nothing
- **WHEN** a request's only question is a choice with one option
- **THEN** the estimate counts 0 tokens
