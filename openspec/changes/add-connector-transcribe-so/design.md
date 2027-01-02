# Design: add-connector-transcribe-so

Decision record for the transcribe.so connector. Vendor contract:
https://transcribe.so/developers/docs (OpenAPI `app/api/v1/openapi/spec.yaml`
in the vendor repo, read 2026-09-26). Precedents: kling (provider-level
async lifecycle, endpoints as data), firecrawl (status URL = request url +
id, one interned lifecycle), saperly (wire body assembled in `start` under a
run-stable `Idempotency-Key`). No schema or engine change; this file exists
because the input deliberately departs from the D25 mirror rule and the
reviewer asked for the reasons to be on record.

## D1 — The input is NOT the vendor mirror (owner, plan v2 2026-09-26)

The vendor's create body is `{source, url, duration_seconds?, language?,
max_charge_usd?}` where `source` is a discriminator the CALLER must classify
(`youtube` | `platform_url` | `external_url` | `upload`). D25 would mirror
that. The connector instead publishes `{url, language?, max_charge_usd,
formats?}`:

- `source` is dropped: it is derivable from the URL and asking an agent to
  classify a host it just pasted is a way to produce 400s, not information;
- `upload` is out of scope (a monid run carries a URL, not a file);
- `formats` is ADDED: it is a connector-side switch (D4) that never reaches
  the wire, and without it every run would fetch three artifacts.

Cost, stated: `schema/inputs.ts` is not a faithful mirror, so a vendor field
added upstream does not appear here until this file is edited. The file's
header says so.

## D2 — The wire body is assembled in `lifecycle.start`, not `input.toRequest`

`input.toRequest` looked like the natural seam for D1's translation, but the
lifecycle hooks receive the POST-toRequest input (`zLifecycleStartData` /
`zLifecycleTickData`: "the validated (post-toRequest) input"). A `toRequest`
that stripped `formats` would leave `poll` unable to read it. So the input
stays whole through the run and `start` builds the flat body at the one
place that sends it, via `utils.request({headers, body})` — the saperly
`place-calls` shape. The endpoint declares no `toRequest` (the spec asserts
it), and the wire body is byte-identical to what a mirror would have sent.

## D3 — `source` is derived from the URL host, by string ops

`youtube.com` / `youtu.be` (any subdomain: `www.`, `m.`, `music.`) →
`youtube`; `podcasts.apple.com`, `open.spotify.com`, `soundcloud.com`,
`vimeo.com`, `twitch.tv`, `loom.com` → `platform_url`; everything else →
`external_url`. The list is the vendor's own `platform_url` roster. `URL` is
not on the closed-term whitelist, so the host is cut out with the firecrawl
string recipe (scheme off, first path segment, userinfo off, port off,
`www.` off). A host the vendor later adds to `platform_url` still works
here as `external_url` only if the vendor accepts it that way — otherwise
it is a 400 and a one-line edit.

Spotify is routed to `platform_url` so the vendor answers it, but the vendor
does not transcribe Spotify: every `open.spotify.com` link is refused before
anything is charged with 400 reason `spotify_unsupported` (quote and create
alike). The notes tell callers to use the episode's Apple Podcasts or
YouTube link instead.

## D4 — `formats` gates the artifact reads; markdown is always fetched

The completed row is read through three separate vendor routes (transcript
markdown, `/subtitles?format=srt`, `?format=vtt`). Fetching all three on
every run triples the output for callers who wanted a transcript, and a long
recording's markdown alone runs to hundreds of KB. `formats` (enum
`markdown | srt | vtt`, default `["markdown"]` at the binding) decides which
reads are issued, one at a time in a fixed order (D11); markdown is unconditional
because it IS the transcript and carries the chapter table of contents. An
EMPTY text body is a legitimate artifact (silent or music-only media has no
cues) — only a non-text body is `malformed_artifact`.

## D5 — Failures settle with FIXED error strings; the id never rides the output

Every monid run bills ONE transcribe.so account (the shared key), so the
transcription id is a cross-tenant handle: whoever holds it can read the
transcript through the vendor's by-id routes with that same key. Hence:

- the id lives only in `state.externalRunId` and no endpoint takes one
  (proposal non-goal #1, permanent);
- terminal failures (`failed`, `cancelled`, `quoted`, artifact 409s) settle
  as OUR synthesized 502 with a fixed `{error: {code, message}}` — the
  row's `error` column is internal diagnostic text (it can name processing
  steps and the id) and the vendor's 409 text names the id; neither is
  copied. The 409
  `reason` enum value (`artifact_missing`, …) IS reused as the code: it is a
  closed vocabulary, not free text;
- chapter items are reduced to `{title, summary, start_seconds,
  end_seconds}`: `id` and `chapter_index` are dropped, and so is `url`,
  because for direct-media sources it falls back to the vendor's dashboard
  deep-link `…/transcriptions/<id>?t=…`. The happy test asserts the id
  string is absent from the serialized output.

A failed job RELEASES its hold on the vendor side (the vendor's API never
charges a failed job), so the fixed message says nothing was charged.

## D6 — No `usage.consolidate`; the fold is the bill (review, 2026-09-26)

The completed row carries `charge_usd`, and the first draft claimed it (D27:
the vendor's meter wins). But the vendor ROUNDS it: the committed happy
fixture records `charge_usd: 0.03` for 2 billed minutes while the doc's fold
is 2 × $0.016667 = 0.033334. Claiming the vendor charge would raise
`usage.mismatch.derived` for this fixture — and in general whenever the
vendor rounds — and that signal is monid's rate-drift alarm
(alibaba/bytedance tests assert it is absent). A false alarm on a rounding
difference is worse than no claim. So: no consolidate, the
engine's evidence × rate settles, `charge_usd` is not returned in the
output, and the happy test deep-equals `usage` as one object to prove no
`mismatch` key exists. If the vendor ever reports the unrounded amount, a
consolidate can be added back as a genuine cross-check.

## D7 — Create 409 / 429 / 5xx throw; everything else is data

The create carries `Idempotency-Key = data.run.runId` (24 h, body-hash bound
upstream). A 409 `not_ready` means the SAME key's first request is still
being served — a job may already exist and be charging — so settling it as
data would leave that job with nothing polling it; the retry replays the key
and receives the job's 202. 429 and 5xx (503 `ProbeUnavailable` included)
mean no job exists yet and the key makes the retry safe. All three THROW
(retriable, kling D7 posture). 400 / 401 / 402 (`insufficient_funds`,
`spend_cap_exceeded`, `max_charge_exceeded`) held nothing and settle as
zero-billed data with the vendor's status and code (400 / 401 envelopes
verbatim, 402 with a fixed message, D14).

## D8 — Poll is the vendor's long-poll; the output `language` is the detected one

`GET /transcriptions/{id}/wait?timeout=25&include=chapters` holds up to 25 s
server-side (requestMs 50 s, D11), so the doc's `pollMs` (2 s) only bridges
consecutive long-polls; an early return that moved the row into
`processing` waits 15 s before the next one. Output `language` is
`detected_language ?? language`: the requested value is usually the literal
"auto", which is not a language.

## D9 — The lifecycle lives on `#transcriptions`, not the provider (refresh 2026-12-14)

The first revision authored start/poll on the provider (kling's posture).
Adding `#quotes` (D10) makes the provider mixed sync/async, and a
provider-level `lifecycle.start` falls through to EVERY endpoint (AGENT.md
gotcha), so it would have replaced the quote's declarative execution with a
paid-job create. The two fns move verbatim to
`endpoints/transcriptions/endpoint.ts`; the provider keeps meta, auth, base
url, timeouts and the dollars pool. Behaviour of `#transcriptions` is
unchanged (the provenance test now names the endpoint file).

## D10 — `#quotes`: the free pre-flight, synchronous, FREE

`POST /quotes` takes the same body as the create and answers 200 with
`{transcription_id, duration_seconds, billed_minutes, retail_usd,
retail_usd_per_min, retail_usd_per_hour, subscription_tier, pipeline_code,
language, title, detected_language, expires_at, addons}`, charging nothing.
It is the natural way for an agent to pick `max_charge_usd` and to find out
that a video is unavailable before spending anything (the same 400 the
create would give). Shape:

- input `{url, language?}` (`.strict()`, the media
  fields shared with `#transcriptions` through
  `connectors/transcribe-so/schema/media.ts`); `source` is derived from the
  host in `input.toRequest` (a sync endpoint: D2's reason for avoiding
  toRequest does not apply, there is no poll that needs the input);
- `output.fromResponse` keeps the price facts and DROPS
  `transcription_id` (the shared-key rule, D5: no vendor id reaches a
  caller), `expires_at` (it dates that id), `subscription_tier` (the
  connector account's plan, not the caller's), `pipeline_code` (one
  pipeline) and the deprecated `addons` / `warnings`;
- `usage.model` FREE.

`retail_usd` is the price on the connector's own account. On a
pay-as-you-go account it is billed_minutes x $0.0167 rounded to the cent;
on an account with included plan hours it reads 0 (the recorded fixture,
made with such a test account, shows exactly that and is kept as observed).
The endpoint note tells the caller to pass at least the larger of
`retail_usd` and billed_minutes x $0.016667 as `max_charge_usd`.

## D11 — Artifact reads are sequential; requestMs is 50 s

Rebased on main (2026-12-14), the formats test failed: with `Promise.all`
the three artifact reads reach the in-order replay transport in whatever
order their auth preambles settle, so a recorded chain could not be
replayed deterministically. The reads now run one at a time (markdown, srt,
vtt), which also keeps them gentle on the key's 60/min budget; they are
small and the extra latency is a few hundred milliseconds on completion
only. requestMs rises from 35 s to 50 s because the vendor now documents
that the preview step of `POST /transcriptions` and `POST /quotes` ends
within 45 s (else a 503 with the idempotency key released).

## D12 — The caller cannot state a duration, and the settle is clamped to the hold (review 2026-12-14)

`max_charge_usd` is checked when the job starts. The vendor's OpenAPI is
explicit that it does not cap what the job can cost later: for
`external_url` and Apple Podcasts sources the quoted duration can be shorter
than the media, and the server trues the hold up to the real duration
(within the quoted duration plus the larger of 120 s or 50%); a job queued
at the account's concurrency cap is re-driven server-side without the
ceiling. Two changes keep a monid caller's bill inside what they
authorized:

- `duration_seconds` is no longer an input (it was advisory upstream). The
  server probes the real duration, so the price checked at start comes
  from the media rather than from a caller's guess, which is the main way
  a quote comes out short.
- `usage.evidence` settles `min(ceil(duration_seconds / 60), held)`, where
  `held = ceil(max_charge_usd / 0.016667)` is the estimate's own count.
  A run never settles above its hold; an upward true-up beyond the hold
  is absorbed (the connector's account pays the difference upstream) and
  logged as a warning. The output still reports the real
  `duration_seconds`. Maintainers who prefer exact settlement can remove
  the clamp: the evidence fn is the only place it lives, and the test
  `evidence: the settle is clamped...` pins it.

## D13 — Rounding between the fold and the vendor's charge

The fold prices a minute at $1/60 ($0.016667, pinned). The vendor charges
the same minutes as $0.0167 (its per-minute rate rounded to four decimals)
times the minutes, then rounds to the cent (0.03 recorded for 2 minutes;
50 minutes charge 0.84 against the fold's 0.83335, 300 minutes 5.01
against 5.0001, 600 minutes 10.02 against 10.0002). The difference is under one cent on files up to 90 minutes, about 0.2% on longer ones (the vendor multiplies $0.0167 by the minutes, then rounds to the cent).
The wire `max_charge_usd` is the caller's value, sent unchanged, and the
vendor compares its cent-rounded charge against it. Effect: a ceiling set
to an exact fold multiple can be refused for free near a cent boundary
(4 minutes fold to 0.066668 but charge 0.07, so `max_charge_usd: 0.066668`
is refused with 402 `max_charge_exceeded`, nothing charged). The
`#quotes` note tells callers to pass at least the quote's `retail_usd`,
which is the vendor's own cent-rounded figure.

## D14 — Create-time 402s keep the code, not the text

A 402 on the create (`insufficient_funds`, `spend_cap_exceeded`,
`max_charge_exceeded`) is the connector's shared account speaking; its
message can state that account's balance and the amount it tried to hold.
The output keeps `error.code` and `error.request_id` and replaces the
message with a fixed one (the same posture as the failed-job path, D5).
400 and 401 envelopes still relay verbatim: they describe the caller's
input, not the account.
