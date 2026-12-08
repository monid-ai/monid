# Proposal: add-connector-getyoutubetranscript

## Why

[GetYouTubeTranscript](https://getyoutubetranscript.com) is a YouTube
transcript and YouTube data API: caption transcripts (plain text or
timestamped, any caption language a video has, optional machine
translation), a video's caption languages, video details, search, a
channel's full upload list, playlist contents and comments. Priced in its
own credits: one credit per successful call, failed calls not charged
(https://getyoutubetranscript.com/pricing, read 2026-12-08). Submitted by
the vendor. It gives the `youtube` category a transcript-first provider
whose whole read surface is seven synchronous GETs on one host.

## What Changes

- **connectors/getyoutubetranscript** — provider
  (`presets.auth.header("x-api-key")` on
  `https://getyoutubetranscript.com/api/v1`, 60 s request / 75 s run, one
  credit pool "GetYouTubeTranscript credits") and 7 endpoints:
  `transcript`, `transcript/languages`, `video`, `search`,
  `channel/videos`, `playlist`, `video/comments`. Identities derive from
  `request.path`; no def pins `endpoint:`.
- **Billing, one pool, one shape.**
  - The provider model is leaf `PER_CALL`, 1 credit, and all seven
    endpoints inherit it. The caller is billed exactly what the vendor
    draws: 1 credit on any 2xx, including an empty list page (no search
    hits, captions turned off), and 0 on any non-2xx (the engine's
    zero-bill rule for provider errors). No endpoint declares its own
    usage, so estimate and evidence are compiler-synthesized.
  - No response body carries a meter, so there is no `consolidate`; the
    tests hold the seven rates as literals.
  - The cheapest standing published rate is $1.50 per 1,000 credits
    (top-ups; plans run $1.65 to $5.00 per 1,000). The $/credit
    conversion is the broker card's, not the doc's.
- **Output** — a provider `output.fromResponse` unwraps the vendor's
  `{ success: true, data }` envelope so the caller gets `data` itself.
  Error bodies (`{ success: false, code, message }`) pass through as
  zero-billed data.
- **Inputs** — `.strict()` mirrors of the vendor OpenAPI
  (https://getyoutubetranscript.com/openapi.json, read 2026-12-08). The
  "id unless cursor" rules on `search`, `channel/videos` and `playlist`
  are cross-field and live in `notes`; the vendor answers 400 (not
  charged) when both are missing.
- **Fixtures** — 8 recorded live 2026-12-08 (seven happy paths and one
  404), trimmed by the recorder; every identifier of one private
  commenter and of one individual creator's search result is replaced by
  placeholders. 9 synthetic: empty search page, empty language list, and
  one vendor error per endpoint (400 BAD_REQUEST, 400 CURSOR_EXPIRED,
  404 VIDEO_UNAVAILABLE, 404 COMMENTS_DISABLED, 429 RATE_LIMITED).
- **Tests** — a provider suite (rate table, fns, unwrap, copy rules,
  recorded replays, schema gates with passing near-twins) plus one suite
  per endpoint (vendor error billed 0, wire shape, schema gate, gated
  live run).
- **ids.lock.json** — only the seven getyoutubetranscript ids are added.

## Capabilities

- `getyoutubetranscript-connector`.

## Non-goals

- **AI speech-to-text transcripts** (`mode=generate|auto` on
  `/transcript`, and `GET /transcript/jobs`). They are priced per minute
  of video (3 credits per minute, minimum 3) and turn asynchronous (202 +
  job) past about 20 s. `mode` is left out of the mirror, so `.strict()`
  refuses it and every `transcript` run is the flat caption path. A later
  change can add them as their own endpoint with the async lifecycle and
  a `PER_UNIT` minutes line.
- `POST/GET /batch` (queued multi-video jobs), `/credits` (account
  balance), `/signup`, `/signup/verify` (key minting), `/resolve`, and
  the other channel and video reads (`channel/latest`, `channel/search`,
  `channel/playlists`, `channel/posts`, `channel/banner`,
  `video/related`, `video/dislikes`, `tiktok/transcript`). Each is a
  small follow-up if there is demand.

## Impact

New connector tree, seven lock entries, this change. No schema, compiler
or engine change; `ENGINE_VERSION` untouched.
