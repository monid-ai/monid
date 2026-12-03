# Design: add-connector-heygen

Decision record for the heygen port (v1 `adaptors/heygen`, 16 defs and one
resource; 10 defs and the resource cross). The contract does not move.
The entries below are the choices the declarative model forced, the
places the port follows today's vendor instead of v1, and the one
construct with no precedent in this repo (D3).

## D1 - Scope: ten endpoints and the voice resource

Owner decision of 2026-12-01 (tasks 1.1, 1.2).

Ported: the three HeyGen Video modes, text-to-speech, speech-to-speech,
the four voice endpoints, Decision, and `heygen/voice`.

Not ported:

- **Avatar 6, two endpoints.** v1 downloads the caller's audio before it
  submits and reads the real duration from the WAV or MP3 bytes; a run
  whose audio is longer than the seconds it reserved is refused locally.
  A hook fn sees a response body only as decoded text or JSON, and
  `Uint8Array` is not a whitelisted global, so the measurement cannot be
  written. HeyGen offers nothing that measures a URL for us: its asset
  upload takes multipart only and its asset metadata has no duration.
  Shipping the endpoints without the check would let a caller reserve a
  short clip and render a long one. They stay in monid-services until the
  engine has a media-duration capability, which is its own change.
- **The four promotion variants.** The contract has no offer, promotion
  or variant, and all four ended on 2026-11-30.
- **Vendor additions since v1.** The first cut matches v1's surface
  (tasks 1.3). The proposal's Non-goals lists each addition; the ones
  that would change a bill or a time budget each need their own rate or
  timing evidence.

## D2 - v1's identities, the vendor's input placement

All ten docs pin `endpoint:` (tasks 1.5). Seven must, because they share
a wire path with another doc (three on `/v3/models/videos`, voices and
voices/clone on `/v3/models/audio/voices`, voices/get and voices/delete
on `.../voices/{voice_id}`). The other three (`text-to-speech`,
`speech-to-speech`, `v1/decision/heygen-decision-1`) would otherwise
derive `v3/models/audio/tts` and the like; keeping v1's names means the
hosted rate-limit selectors, probes and pages need no rename.

The input is HeyGen's wire shape, the decision class of kling D2 and
alibaba D2: v1's ids are kept and the mirror is the vendor's request. It
matters on the three endpoints whose upstream parameters are not a body.
v1 took all of them in a body; here `voices` takes `limit` and `token`
in `queryParams`, and `voices/get` and `voices/delete` take `voice_id`
in `pathParams` (channel3's list and detail endpoints are the form).
Cost, stated: a caller migrating from v1 moves these three inputs.
saperly's port is the other shape in this repo: it keeps `numberId` in
the body and moves it to the path in `input.toRequest`. Consequences:

- `voices/get` and `voices/delete` refuse the v1 shape, because
  `pathParams.voice_id` is required. `voices` has no required field, so
  a v1-shaped body is not refused by its schema. Nothing here drops it
  either: `input.toRequest` only adds `type=public` to the query. A doc
  cannot declare "no body", and refusing input in an undeclared location
  is an engine rule (the channel3 proposal says the same and names the
  follow-up). Today the engine forwards the body and Deno's `fetch`
  refuses a GET that carries one, so the run fails as a transport error
  and nothing reaches HeyGen.
- A binding key reads any validated location: `voices/delete` is keyed
  on `$.pathParams.voice_id`.
- The shared voice gate reads the id from the path on the GET and from
  the body on the two POSTs. The method decides, never whichever is
  present, so the id that is checked is the id that is sent (D3).
- Every doc declares a strict `queryParams`, empty on all but `voices`.
  The engine validates only the locations a doc declares and forwards
  the rest, so an undeclared query would reach HeyGen unvalidated
  (channel3 and dataforseo carry the same gate). On `voices` this is the
  tenancy rule of D3, not hygiene.

## D3 - The voice gate: keyless bindings and one shared start

One HeyGen workspace sits behind the operator's key. The key can speak
with, read and delete every voice any caller cloned. A clone's id has the
same shape as a public voice's (32 lowercase hex characters), and
`GET voices/{id}` reports no visibility (`mode` is `instant` for both).
Clone ids are not secret either: HeyGen's audio URLs carry the voice id
in their path, so a caller who shares a result shares the id. v1
therefore read HeyGen's public list on every run that carried a
`voice_id`: a listed id passed, any other had to be the caller's own
voice resource.

That list no longer scales (live, 2026-12-01): 2,654 public voices at
50 a page, 54 reads and 47 seconds for an id that is not on it. HeyGen
counts reads per user and per path, so every page spends the one
budget of `GET /v3/models/audio/voices`, which the `voices` endpoint
shares. That budget is 300 a minute on HeyGen's Pay-As-You-Go and
subscription plans and 1,000 on Enterprise; which one the account is on
is not confirmed. At 300, about five gated calls a minute with ids not
on the list would exhaust it, and a made-up id costs the caller nothing.
It also costs v1 that much on every call today.

So the gate reads the one voice instead, and tells a clone by its
upstream NAME, which only Monid writes:

- `voices/clone` sends `name: "monid-<run id>"` (D5). The caller's label
  never reaches HeyGen, so no caller can write a name into or out of the
  mark.
- v1 named its clones after its run id, a 26-character ULID, or
  `monid-voice` without one. The mark is therefore: the name starts with
  `monid-`, or is exactly a 26-character Crockford base32 ULID in upper
  case. On 2026-12-01 the workspace held 57 clones, every one a ULID
  name, and none of the 2,654 public names matched either form. So
  existing v1 clones are covered without a rename, and the hosted
  mapping of D9 is the only cutover step.
- A clone is readable by id, with the name it was given, the moment
  HeyGen answers 202 (`PENDING`, then `ACTIVE` about five seconds later;
  live 2026-12-01), so there is no window in which a new clone reads as
  public.
- A read without a name is refused. The verdict rests on the name, and
  HeyGen's API reference lists `name` as a required, non-nullable string
  of the voice object (read 2026-12-02); each of the 2,654 public voices
  carried a non-empty one on 2026-12-01. A 2xx read whose `name` is
  missing, `null`, empty or not a string therefore means the shape has
  changed. Passing it as public would let every clone through, so it
  answers the same 404 as a clone, with a warning. No call under today's
  contract reaches this branch: it is there so that a drift in HeyGen's
  response closes the gate instead of opening it (HeyGen does write
  absent fields as `null` elsewhere, D6).
- `GET /v3/models/audio/voices/{id}` is an ID-based path, which HeyGen
  counts per id: the gate no longer spends a shared budget.

The residual case: a voice created in the workspace by hand (HeyGen's
web app) carries no mark and passes as public. None existed on
2026-12-01; the workspace is not to be used that way.

A keyed `uses` or `reads` binding cannot express this. The engine
pre-gates a keyed binding unconditionally, so every public voice would
answer 404. The binding schema allows a keyless binding (saperly
`list-numbers`), which gates nothing and only opens
`utils.resources.owned`. So:

- `text-to-speech` and `speech-to-speech` declare
  `uses: [{id: "heygen/voice"}]`, `voices/get` declares
  `reads: [{id: "heygen/voice"}]`, all without a key.
- The verdict is reached in `schema/voice-gate.ts`, ONE fn value that all
  three docs reference, so the compiler interns one fnTable entry and the
  tenancy rule is provably the same code on each (asserted in
  `provider.test.ts`). The fn derives its two per-endpoint differences
  from ctx: the GET names the voice in its path and the two POSTs in
  their body, and only the `/audio/sts` route is sent an idempotency
  key.
- Ownership is asked first: an owned clone costs no extra read. Any
  other id costs exactly one `GET voices/{id}`. For `voices/get` that
  read IS the answer, so it is never sent twice.
- A marked voice the workspace does not own answers `404 {error: {code:
  "voice_not_found", message: "Voice not found."}}`. v1 answered the
  platform's uniform 404; the status is the same and the body differs.
- That body is the gate's own. HeyGen's 404 for an id it does not have,
  recorded on 2026-12-02 and relayed as it is (next item), is
  `{error: {code: "voice_not_found", doc_url: "https://developers.heygen.com/docs/error-codes#voice-not-found",
  message: "Voice not found", request_id: <32 hex>}}`. A caller can
  therefore tell another workspace's clone from an id that does not
  exist. Accepted (owner, 2026-12-02): whoever holds a clone's id almost
  always took it from a Monid output, so learning that it is a clone
  tells them nothing new, and they still cannot use it. Making the two
  bodies identical would have meant either dropping HeyGen's
  `request_id` from a relayed 404 or forging one.
- A non-2xx voice read, HeyGen's own 404 included, is relayed as
  provider data with zero usage. v1 threw (retriable for 429 and 5xx).
  Relaying follows this repo's error law, and the caller sees the same
  error the request itself would have met.

`voices/delete` is different and uses the engine's own pre-gate: only an
owned voice can be deleted, so its `releases` binding is keyed on
`$.pathParams.voice_id`.

`voices` never lists a private voice. HeyGen's `type` defaults to
`private`. The strict query schema has no `type`, and `input.toRequest`
writes `type=public` after the caller's two paging parameters.

## D4 - Mirror, binding, and the rules that became notes

`schema/inputs.ts` mirrors the vendor request for the fields the endpoint
offers. Tightening lives at the binding:

- **Vendor constants are defaulted.** `model: "heygen-video-1"` and the
  three `mode` literals are required by HeyGen and have one legal value
  per endpoint. v1 pinned them inside its start and refused them in the
  body. Here they are mirror fields, optional with a binding default, so
  the validated body IS the wire body and the three modes share one
  submit fn. A caller who sends them must send the one value.
- **Rate selectors.** `resolution` is required on the three video
  bindings (HeyGen defaults it to 768p; a default here would price a
  body that forgot it). `model` on text-to-speech and Decision takes
  HeyGen's own default, which is then sent, so the estimate, the request
  and the settle agree on the line.
- **`duration` takes HeyGen's default, 5**, so the estimate reads what is
  sent.
- **Count limits on records** (`questions`, `criteria`, the three media
  maps) ride `.meta({minProperties, maxProperties})`: zod's record has no
  size bound, and the keywords compile into the JSON Schema the engine
  enforces. `maxDurationSeconds` on the speech-to-speech recording and on
  Decision's videos and audio clips is carried the same way as a
  published annotation only; nothing enforces it and HeyGen measures the
  media itself.

Two fields are narrower than the vendor's, each because the wider range
had no rate or timing evidence (D1): reference-to-video `duration`
stops at 15 (HeyGen takes 30; until 2026-12-02 it billed a longer clip
at a long-clip rate, which HeyGen has since dropped, so widening it is
now only a reserve and timing question, tasks 11.4) and text-to-speech
`text` at 5,000 characters (HeyGen takes 10,000).

Cross-field rules do not survive compilation. v1 enforced thirteen with
`refine`; here each is a note and HeyGen's 400, which is not charged:

- over 15 seconds needs `prompt_enhancement` quality or turbo;
- at 1080p and 2k, `aspect_ratio` must be 16:9 or 9:16;
- reference-to-video needs at least one reference image or video;
- HeyGen's total of 15 references (v1 capped it at 12; the vendor's own
  limit now stands);
- clone `image` excludes `gender` and `age`;
- Decision's 4,096 options in total.

The "at least one reference" rule is deliberately not a union of
`required` arms, the usual form. HeyGen's guide requires an image or a
video while its API reference says "image, video, or audio", so a local
gate could be stricter than the vendor; and ajv skips `useDefaults`
inside `anyOf`, so the arms would lose the `duration` default the
estimate reads.

Dropped with no replacement, as hosted concerns: v1's 2 MB request-body
check on Decision (a platform limit; HeyGen takes 32 MiB), and its
restoration of ISO timestamps that the hosted payload converter turns
into dates.

## D5 - The clone's name is the caller's, not HeyGen's

HeyGen's instant-voice request has a required `name`. v1 never sent the
caller's: the upstream voice is named after the run, and the caller's
label lives only on the owned resource, so one caller's text is never
stored in the workspace all callers share. The mirror therefore omits
`mode` and `name`; the binding adds OUR `name` (1-100 characters); the
start removes it and sends `mode: "instant"` and
`name: "monid-<run id>"`. The seed and `output.fromResponse` put the
caller's label back.

The `monid-` prefix is load-bearing: it is the mark by which the voice
gate (D3) knows a clone. v1 sent the bare run id, a ULID, which the gate
also recognises.

A consequence carried over from v1: `voices/get` on a clone shows the
upstream name (`monid-<run id>`), not the caller's label. The endpoint's
notes say so.

## D6 - Billing: list rates, per unit, lines selected by the request

- **Pool.** The key draws US dollars, so the pool is `default`, "US
  dollars", declared once on the provider (minimax D2). The account is
  `usage_based` since at least 2026-12-01: HeyGen's request log labels
  each charge `credits` at the US dollar list rates, and the invoice is
  HeyGen's Billing page (D10).
- **List rates only.** The doc carries what HeyGen charges at list. Any
  negotiated rate and any markup are hosted concerns and belong on the
  broker's rate card.
- **Per unit, never per block.** v1's cards read "$0.12 per 60 seconds",
  "$0.03 per 1,000 characters", "$0.09 per 1,000,000 tokens" and were
  folded proportionally. `every` here is a block rate
  (`ceil(quantity / every) x amount`), which would bill 41 seconds as a
  minute. Each is written per unit: 0.002 per second of
  speech-to-speech, 0.00025 and 0.004/60 per second of text-to-speech
  ($0.015 and $0.004 a minute), 0.00000009 and 0.00000014 per token.
- **Whole seconds, a known limit of the engine contract.** The fold
  bills whole increments: `every` is an integer of at least 1
  (`shared/core/schema/usage/model/per-unit.ts`) and the fold is
  `ceil(quantity / every) x amount` (`shared/core/schema/usage/validate.ts`).
  The unit vocabulary stops at SECOND (`shared/core/schema/usage/unit.ts`).
  Both are deliberate (add-async-run-protocol design, items 3 and 5:
  block rates, credits re-derivable from evidence), so a SECOND line
  bills whole seconds and nothing finer can be written without the
  unit lying about its count.
  HeyGen bills the reference-video seconds it reads unrounded (receipt
  of 2026-12-01), so reference-to-video adds them to the output seconds
  as they are and lets the fold round the total once. It over-collects
  by less than one second's rate on a run with a reference video, and
  never under-collects. Example: 5 output seconds and 5.258 read bill
  11 seconds, 0.742 more than HeyGen charges: about $0.019 at 480p and
  $0.070 at 2k, roughly 7% of that run, less on longer runs.
  Owner decision (2026-12-02): this change leaves it. The way to bill
  exactly is an engine change, appending `MILLISECOND` to the unit
  vocabulary (an engine minor bump, per `unit.ts`) and counting
  reference-to-video in milliseconds; a fractional `every` would change
  the contract's whole-increment meaning and is not the route. Whether
  the engine takes that change is open for discussion (tasks 11.6b).
- **Selection is a counting rule.** v1's matrices and tiers become
  COMPOSITE lines, and the fns place the count on one of them:
  resolution for video, `model` for speech and Decision. The key is read
  from the request, never from an echo in the response. Until
  2026-12-02 video also had a long-clip line per resolution (a clip over
  15 seconds billed every second at a higher rate); HeyGen dropped that
  rate on 2026-12-02 and the lines went with it.
- **No `consolidate`.** No HeyGen response carries a charge. Video
  reports seconds, speech a duration, Decision a token count: evidence.
  There is therefore no per-run `usage.mismatch` signal; the rates are
  guarded by the literal table in `provider.test.ts` and by receipts
  (tasks 9).
- **Estimates.** Video: the requested seconds; `auto` reserves the mode's
  ceiling (30, or 15 for reference-to-video). Reference-to-video adds the
  whole 15-second reference budget when any video is passed: HeyGen now
  shares one 15-second budget across up to three clips, where v1 held 5
  seconds per clip, which under-reserves a single long clip by up to 10
  seconds. Speech-to-speech reserves HeyGen's 300-second cap, since the
  recording's length is unknown before the run. Decision reserves a token
  ceiling (v1's formula, reads per question times a per-read bound).
  v1 computed holds on the raw body and fell back to the dearest row for
  an unreadable one; here the estimate runs on the validated input, so
  there is nothing unreadable to fall back from.
- **Evidence reads tolerate `null`.** HeyGen writes absent fields as
  `null` (`duration` on a job that is not complete, `next_token` on the
  last page). `utils.json.optionalNum` and `optionalStr` throw on a
  present value of the wrong type, which would fail a run after HeyGen
  has charged for it. Every vendor read that may be `null` uses
  `optionalGet` and a type test, and an unreadable basis bills zero with
  a warning.
- **Text-to-speech bills seconds of speech.** HeyGen bills the speech it
  generates by its length, each call rounded up to a whole second, at
  its per-minute list rates (D10). The response's `data.duration` is
  that length, so the evidence is `data.duration` rounded up, and 0 with
  a warning when it is not a positive number, as speech-to-speech does.
  The length is unknown before the run, so the estimate reads the text
  at 3 characters a second. Spoken Chinese, one syllable a character,
  runs at about 4 to 5 a second, and the test key's English calls ran
  at 16 to 18, so the hold covers the slowest text and the settle
  returns the rest. The characters are Unicode code points, the unit the
  input schema's 5,000 limit counts (the compiled `maxLength`, which the
  engine's validator counts in code points). `text.length` counts UTF-16
  units, so a character outside the basic plane (an emoji, a rare CJK
  ideograph) would be let in as one and held as two (review of PR
  #309). Until 2026-12-03 text-to-speech billed per character, which
  matched HeyGen only for text read at about 16 characters a second
  (tasks 14.2).

## D7 - Output: one unwrap, no billing stamps

HeyGen wraps a single result as `{data: {...}}`. v1 returned the inner
object from each start. Here usage evidence must read the raw envelope,
so the lifecycle fns relay it whole and one provider-level
`output.fromResponse` unwraps afterwards. It returns the body unchanged
when `data` is not an object, which covers the voice list (an array, with
`has_more` and `next_token` beside it) and the local voices/delete
acknowledgement. A failed video job is the exception: the poll settles it
as a 500, which `fromResponse` never sees, so the poll itself returns the
job.

v1 stamped derived billing fields onto its outputs (`billing` on a video,
`billed_characters`, `billed_seconds`) because its price cards could only
read fields that existed. Evidence needs no such prop and the stamps are
not carried (minimax D7 and five other ports made the same call). The
bases stay visible in the output as HeyGen reports them: `duration` and
`input_video_duration`.

v1's structured `hints` have no slot in the doc; their content is in the
descriptions and notes.

## D8 - Run protocol

- **Video** (minimax `video-h3`): submit, then poll every 10 seconds for
  up to 30 minutes. The idempotency key is `{runId}:submit`; without one
  a retried start creates, and bills, a second generation. A 2xx without
  a `video_id` throws non-retriably, since a keyed retry replays the same
  answer.
- **A read that fails says nothing about the job.** HeyGen runs a
  submitted job to completion. On a 408, 429 or 5xx the poll keeps
  polling (firecrawl D2), as it does on a status it does not recognise;
  v1 threw a retriable error on the former. Any other non-2xx read is
  relayed as data, bounded like everything else by `runMs`.
- **A rate-limited read waits out `Retry-After`** (outbound-dev's job
  read; review of PR #309). HeyGen's 429 states its cooldown in seconds,
  and one key carries every caller's polls against one limit, so a read
  sent inside the cooldown is refused again and counts again. The next
  poll waits the stated seconds, bounded to 1-120. A 429 that states
  none waits 30 seconds; a 408 or 5xx that states none keeps the cadence.
- **A keyed request left unanswered keeps the run open** (review of PR
  #309; this closes tasks 9.7). HeyGen keeps a key for 24 hours: a
  repeat of a request it finished is answered with the first response,
  and a repeat that arrives while the first is still running is answered
  `409 request_in_progress`. So a request can run, and be billed, with
  no answer in hand: when it is lost in transit, when a retried start
  meets the first attempt still in flight, and, for speech-to-speech,
  when HeyGen's own 150-second limit passes (`504 gateway_timeout`; its
  documentation says the conversion goes on and can still be charged,
  and to ask again with the same key). Relaying that as data settles
  zero beside a charge, and for a video ends the run without the video;
  for a clone it leaves a voice nobody owns. Failing the run instead is
  no better: `run()` mints a new run id, so a new run sends a new key
  (second review of PR #309). What each keyed request does:

  | request | left unanswered when | then | wait when none is stated | repeats at most |
  | --- | --- | --- | --- | --- |
  | video submit | lost in transit, `409 request_in_progress` | `RUNNING`, `stage: "submit"`; the poll sends the same submit again until an answer names the job (outbound-dev `people/enrich/batch`) | 30 s | 59 in 30 min |
  | speech-to-speech | lost in transit, `503`, `504`, `409 request_in_progress` | `RUNNING`, `stage: "submit"`; its poll, which exists only for this, sends the same request again until it is answered | 30 s | 19 in 600 s |
  | voice clone | lost in transit, `409 request_in_progress` | `RUNNING`, `stage: "submit"`; its poll, which exists only for this, sends the same request, body and key again until it is answered; a 2xx provisions the voice it names, once | 10 s (HeyGen: "retry with backoff") | 11 in 120 s |

  Speech-to-speech's `503 service_unavailable` is HeyGen asking for the
  same request after `Retry-After` (busy, or the recording did not
  download in time), so its first one waits too, as a repeat's always
  did. A repeat that is itself lost, or answers 408, 429, a 5xx or that
  409, waits and is sent again. Any other answer, to the first request or
  to a repeat, is HeyGen's answer to that request and ends the run as
  data: on the first video submit or clone a 5xx still does, as before,
  because nothing documents a job behind it.

  Every wait is the answer's `Retry-After`, at least a second and at most
  the run budget, or the fallback above. A repeat is never sent before
  its wait ends. The engine cuts a wait to what the budget has left and
  then polls anyway, and a fn has no clock, so the poll sums the time
  since the start from what the engine records (`timing.startRequestMs`,
  `timing.pollMsTotal`) and the waits the run asked for
  (`state.data.waitedMs`). When that comes within a second of the budget
  the last wait was cut: the poll sends nothing and returns `RUNNING`,
  and the engine ends the run with its usual `TIMEOUT`. The second keeps
  the engine's own overhead between ticks, which the sum leaves out, on
  the safe side. The repeat count is capped at what the fallback wait
  fits in the budget (`timing.attempts` counts them: every earlier poll
  sent one), so a short `Retry-After` cannot spend more of the limit
  every caller shares than the fallback would. A run past its cap sends
  nothing more and times out at its budget. The budgets are literals in
  the fns, which read no doc field; each doc's comment says so, and the
  count tests fail on a mismatch.

  Limits, stated: none of the three has a `stop`, so a run that reaches
  its budget unanswered times out exactly as one whose named job
  outlasts the budget does, and is not flagged apart from it. Each
  speech-to-speech repeat counts against the 30-a-minute limit every
  caller shares. A 503 or 504 cannot be told apart by cause: HeyGen's
  error reference also gives `gateway_timeout` for a media URL that does
  not respond in time, and its 503 covers a recording that did not
  download in time. If speech-to-speech answers that way for a recording
  it cannot fetch, the request is repeated until the cap or the budget
  ends it, and the caller waits up to 10 minutes for a timeout instead of
  receiving the 503 or 504. What a repeat answers after a first 504 has
  not been observed live (tasks 12.9).
- **No stop.** HeyGen has no cancel for model videos (v1
  `stoppable: false`).
- **Speech** is one blocking call inside `lifecycle.start`, with a 180 s
  request window (v1's value; 5,000 characters took 63 seconds, and
  speech-to-speech may take 150). Speech-to-speech sends `{runId}:sts`;
  HeyGen deduplicates no text-to-speech request. Text-to-speech keeps
  v1's 240 s run window. Speech-to-speech has 600 s and a 30-second
  cadence, for the case above only: the first call, the waits, and one
  more full conversion. A run that is answered never reaches its poll.
  Whether a host treats a doc with a poll as asynchronous is the host's
  (tasks 9.8); since the second review that includes `voices/clone`.
- **Timeouts** otherwise mirror v1's endpoint-execution config: 60 s
  request, 120 s run. `voices/clone` keeps them and adds a 10-second
  cadence for the case above.

## D9 - The voice resource

`heygen/voice` (v1: provider `heygen`, slug `HeygenVoice`). Data is the
caller's label. Free to hold: `resourceUsage.free()`. `verify` reads the
voice: 404 is inactive, `FAILED` is inactive (the recording was refused
and the voice can never speak), any other non-2xx throws so that a flaky
read never releases a voice. `release` deletes it: HeyGen answers 200
again on a repeat, and 404 and 410 also conclude.

`voices/delete` performs no upstream call (saperly `release-numbers`):
the keyed binding gates ownership and a success settle marks the release,
which the host executes once through the resource def. When the host
executes it is host policy; the copy does not promise "immediately".

The resource id changes across the port. At cutover the host has to map
existing v1 voices to `heygen/voice`, or the gate of D3 will treat their
owners as strangers. Their upstream names (v1 run ids) already carry the
gate's mark, so HeyGen needs no rename.

## D10 - Rate provenance, and what is not verified

HeyGen's public documentation publishes no unit price. The rates come
from three places (2026-12-03):

- **HeyGen's notice of the rates in force from 2026-12-02 00:01 Pacific
  (08:01 UTC)**, relayed in Linear MON-773: video and
  reference-to-video per second by resolution, and HeyGen Voice per
  million characters. That notice also says a clip over 15 seconds bills
  at the same per-second rate.
- **The v1 adaptor as of 2026-11-20**, taken from HeyGen's platform price
  table (`platform.heygen.com/pricing`, sign-in required), for what the
  notice does not cover.
- **HeyGen's Billing page** (`platform.heygen.com/billing`, sign-in
  required, read 2026-12-03), which is the invoice. Each product line
  is quantity times unit price, net of the negotiated rate, a hosted
  concern (D6). The quantities are seconds or minutes of output, and a
  per-key view lists each API key's own. It counts HeyGen Voice and
  Voice Turbo in minutes of speech, which sets text-to-speech's unit.

| card | rate | source | receipt |
| --- | --- | --- | --- |
| text-to-video, image-to-video | 0.02 / 0.035 / 0.075 / 0.075 per second at 480p / 768p / 1080p / 2k | notice | none at these rates yet (tasks 11.3). On 2026-12-01 the launch rate, 0.01 at 480p, matched to the cent |
| reference-to-video | 0.025 / 0.05 / 0.08 / 0.095 per second | notice | none at these rates yet. On 2026-12-01 the launch rate, 0.035 at 480p, matched, with the read seconds unrounded |
| reference image past the first two | 0.04 | v1 | not in the notice. The 2026-12-01 receipt implies about 0.02 at the launch rate |
| text-to-speech | 0.015 (Voice), 0.004 (Turbo) per minute of speech, written per second | the notice's figures, the Billing page's unit | the test key's HeyGen Voice quantity is 3.95 minutes: its two heygen-voice-1 calls, 17.08 and 218.44 seconds, each rounded up to a whole second (237 seconds). Per 1,000 characters it would be 4.282 |
| speech-to-speech | 0.002 per second | v1 | 17.08 seconds billed 3/60 in the request log on 2026-12-01, consistent. On the Billing page the test key's 0.3 minutes are that call rounded up to 18 seconds |
| Decision | 0.00000009 / 0.00000014 per token | v1, rates from 2026-12-01 (owner decision, tasks 1.6) | none: HeyGen logs `charge: null` |

HeyGen's request log (`GET /v3/requests`) shows each charge rounded up
to 1/60 of a dollar, but the request log is not the invoice. The Billing
page bills each product line as quantity times unit price, with the
quantities in seconds or minutes of output and no per-call rounding
(read 2026-12-03). The fold follows the Billing page, so there is no
per-call line (tasks 11.5, 14.1).

The Video guide's sentence that 1080p and 2k bill at three times the
768p rate does not match the notice either (0.075 is not 3 x 0.035). The
notice is followed.

## D11 - v1 behaviour with no place in a connector

Left to the host, unchanged in monid-services: the wallet balance read
(`GET /v3/users/me`), retry counts, rate-limit rules, taxonomy placement
and tags, the execution-mode flag (v1 ran both speech endpoints as
asynchronous), Decision's overflow of outputs past 256 KB into a
workspace file, and the marker v1 put on a Decision run that returned
answers without a token count (a warning log here).

## D12 - One category leaf

`decision-models` did not exist in `connectors/categories.ts`. It is
added with the monid-services taxonomy's name and description (tasks
1.7). `video-generation` and `speech` already exist.
