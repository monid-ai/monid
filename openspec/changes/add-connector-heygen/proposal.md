# Proposal: add-connector-heygen

## Why

HeyGen is a live v1 monid-services provider: sixteen endpoints on the
`/v3/models` surface of `api.heygen.com` (HeyGen Video 1, HeyGen Voice 1,
Avatar 6, HeyGen Decision 1) and one resource, the cloned voice. This
change ports the ten endpoints and the resource that the connector
contract can carry today. It is the second connector with a resource
(after saperly) and the first whose resource gate has to let non-owned
things through: a `voice_id` is either the caller's clone or one of
HeyGen's public voices, and the two are indistinguishable by id.

Everything it needs already exists: the lifecycle family carries the
video submit-and-poll and the blocking speech calls, the resource
bindings carry the clone, and the D26 billing algebra carries every rate.
No engine, schema or compiler change.

## What Changes

- **connectors/heygen**: 10 endpoints and 1 resource,
  `presets.auth.header("X-Api-Key")`, baseUrl `https://api.heygen.com`,
  ONE credit pool (`default`, US dollars) declared on the provider. Every
  endpoint pins `endpoint:` to its v1 identity (design D2).

  | id (`heygen#` +) | upstream | execution | usage |
  | --- | --- | --- | --- |
  | `v1/video/heygen-video-1-t2v` | `POST /v3/models/videos` | start + poll | COMPOSITE, 4 SECOND lines (one per resolution) |
  | `v1/video/heygen-video-1-i2v` | same | same | same card |
  | `v1/video/heygen-video-1-r2v` | same | same | COMPOSITE, 4 SECOND lines + 1 RESULT line (reference images past two) |
  | `text-to-speech` | `POST /v3/models/audio/tts` | blocking start, voice gate | COMPOSITE, 2 CHARACTER lines by model |
  | `speech-to-speech` | `POST /v3/models/audio/sts` | blocking start, voice gate; a poll that only repeats a request left unanswered | PER_UNIT SECOND |
  | `voices` | `GET /v3/models/audio/voices?type=public` | declarative | FREE |
  | `voices/get` | `GET /v3/models/audio/voices/{voice_id}` | start, voice gate | FREE |
  | `voices/clone` | `POST /v3/models/audio/voices` | start, provisions; a poll that only repeats a request left unanswered | FREE |
  | `voices/delete` | none at run time | local start, releases | FREE |
  | `v1/decision/heygen-decision-1` | `POST /v3/models/decisions` | declarative | COMPOSITE, 2 TOKEN lines by model |

- **`heygen/voice`**: an instant voice cloned from the caller's
  recording. Free to hold (`resourceUsage.free()`), `verify` and
  `release` against `GET` / `DELETE /v3/models/audio/voices/{voice_id}`.
- **The voice gate** (design D3): text-to-speech, speech-to-speech and
  voices/get share ONE `lifecycle.start`. A `voice_id` passes when the
  calling workspace owns it, or when HeyGen's read of it shows a name
  Monid did not write (a public voice). A Monid clone the workspace does
  not own answers 404 `voice_not_found`, before the request that would
  bill, and so does a read that carries no name. `voices/clone` names
  every upstream voice
  `monid-<run id>` so that the gate can tell. Their bindings are keyless,
  because a keyed binding would refuse every public voice.
- **`/voices` always sends `type=public`.** HeyGen's default lists the
  voices of the workspace behind the key, which are every caller's
  clones. The strict query schema has no `type` and `input.toRequest`
  writes it last, so nothing a caller sends can select it.
- **No `usage.consolidate`.** No response carries a charge; the derived
  fold settles. Rates are HeyGen's list rates, written per unit (design
  D6).
- **One provider `output.fromResponse`** unwraps HeyGen's `{data: ...}`
  envelope; the voice list keeps its envelope (its `data` is the array and
  the paging fields sit beside it). v1's derived billing stamps on the
  output (`billing`, `billed_characters`, `billed_seconds`) are not
  carried (design D7).
- **The input is HeyGen's wire shape** (design D2, the kling D2 and
  alibaba D2 decision class). v1 took every parameter in a body. Here
  `voices` takes `limit` and `token` in `queryParams`, and `voices/get`
  and `voices/delete` take `voice_id` in `pathParams`. A caller
  migrating from v1 moves these three inputs; the ids do not change.
- **Differences from v1 that follow the vendor as it is today** (owner
  decision, tasks 1.4): a reference-to-video run with any reference video
  reserves the whole 15-second budget the references share (v1 held 5
  seconds per clip, which HeyGen no longer applies); the copy says
  `video_url` is a signed link that expires, that the public list comes
  in voice-library order, and that reference videos share one budget;
  HeyGen's total of 15 references is not narrowed to v1's 12.
- **One new category leaf**, `decision-models`, named and described as
  the monid-services taxonomy has it.
- **Synthetic fixtures** (`synthetic-` prefix): no HeyGen key is held in
  this repo. Their shapes follow HeyGen's OpenAPI and Decision
  documentation as read on 2026-12-01.

## Capabilities

- `heygen-connector`.

## Precedents

- minimax: `video-h3` for submit-and-poll with per-second lines by
  resolution, and `text-to-speech` for a model-selected rate as two
  lines.
- saperly: `phone-number` for the resource def, `provision-numbers` /
  `release-numbers` for the provisions and releases bindings,
  `list-numbers` for a keyless binding served from the ownership window,
  and `schema/call-lifecycle.ts` for lifecycle and usage fns authored
  once and shared by reference.
- firecrawl: a transient failure of the status read keeps the run
  polling (D2 there).
- outbound-dev: the wire suite in `provider.test.ts`, a fetch that
  records what the engine sends; `people/enrich/batch` for a keyed
  submit left unanswered that the poll sends again, and the job read's
  `Retry-After` (design D8).
- orbit: a poll that reads the engine's own `timing` (`attempts`), here
  also to tell a wait the run budget cut short (design D8).
- channel3: `limit` and a cursor in `queryParams`, an id in `pathParams`
  with its "goes in pathParams" note, and the empty strict
  `queryParams`.

## Non-goals

- **Avatar 6** (`v1/video/heygen-avatar-6-i2v`, `-r2v`) stays in
  monid-services. Before submitting, v1 downloads the caller's audio and
  reads its real duration from the bytes, and refuses a run whose audio
  is longer than the seconds it reserved. A hook cannot read a binary
  response, and HeyGen offers no route that measures a URL. Dropping the
  measurement would let a caller under-declare the length. It needs a
  host capability first.
- **v1's four promotion offers** (three half-price video variants and a
  no-charge speech model). The contract has no notion of an offer, and
  the promotions ended on 2026-11-30.
- **What HeyGen has added since v1** is not carried in this change; each
  is its own increment because it changes a bill, a time budget or the
  tenancy surface: reference-to-video beyond 15 seconds (it changes the
  reserve; the long-clip rate that also blocked it ended on 2026-12-02),
  text-to-speech beyond 5,000
  characters (HeyGen takes 10,000; the 180-second window is sized for
  5,000), `output_format`, Avatar 6's fast tier, `mode: design` voices,
  `GET /v3/models/audio/voices/languages`, HeyGen Image 1, the
  public-list filters, image-to-video `end_image`, and the speech
  controls (`seed`, `speed`, `pitch_shift`, `pitch_variance`,
  `apply_text_normalization`, `pronunciation_dictionary`).
- **Fields that act inside the operator's HeyGen account**: `asset_id`
  and `base64` assets, `callback_url` / `callback_id`, `end_user_id`,
  `previous_request_ids` / `next_request_ids`. Each is absent from the
  mirror with its reason beside it.
- The rest of HeyGen's API (the avatar, template, translation and agent
  surfaces, assets, webhooks, account and usage) is out, as in v1: it
  either stores state in the workspace every caller shares or lists every
  caller's jobs.

## Impact

New connector tree, one category leaf, eleven lines in
`connectors/ids.lock.json`. No schema, compiler or engine change:
`ENGINE_VERSION` is unchanged, no new `Unit`, no new preset, no new hook,
and every existing doc compiles byte-identically. monid-services keeps
serving HeyGen from its v1 adaptor until the catalog pin moves; nothing
here changes live behaviour.
