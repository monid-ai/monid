# Proposal: add-media-transports

## Why

The engine moves JSON only. `engine/transport.ts` reads every response with
`response.text()` and every request body is `JSON.stringify`-ed, so four shapes
media providers need cannot port:

1. **Binary responses** — audio, images and video come back as bytes; read as
   text they are corrupted, and there is nowhere to put megabytes of them.
2. **File inputs** — some vendors accept only a multipart file upload, not a
   URL.
3. **Multipart form encoding** — some vendors take only `multipart/form-data`
   even when every field is text (elevenlabs speech-to-text: the audio is a
   `source_url` field).
4. **Large artifacts** — even inside JSON (gemini video returns the MP4 as
   base64), multi-MB media does not belong in run output or fn state.

That is ~30 hosted endpoints across elevenlabs, fishaudio, topaz, gemini video,
smolmachine and contextdev (issue monid-ai/monid#170), plus two items already
parked on it in this repo: `contextdev#parse` (raw file request body,
add-connector-contextdev D6) and the Bright Data screenshot variant dropped on
#68 because its PNG would come back corrupted.

## What Changes

- **`request.body` — a declared WIRE ENCODING** (`json` | `multipart` |
  `binary`) plus the media sources it needs: body fields whose value is a
  caller-supplied public https URL that the transport fetches and sends as bytes
  — as a multipart FILE part, as the whole request body, or inlined as base64 at
  a JSON path. ABSENT ⇒ today's JSON body, byte-for-byte.
- **The transport owns the encoding**: `PreparedRequest.body` becomes a
  `RequestBody` union (`json` | `multipart` | `binary`) that `directTransport`
  materializes (multipart bytes, fetched file parts, base64 inlining). The ONE
  URL relay guard — https only, no credentials, no private/loopback targets, no
  redirects — and its 20 MiB cap live beside it, so a hosted transport inherits
  one rule, not a copy.
- **Binary responses stop being corrupted**: the transport sniffs the response
  content type, reads bytes under a cap, and returns `TransportResponse.bytes`;
  textual bodies keep the exact read they have today (no content type ⇒ text).
- **`output.media[]`** — declared JSON paths holding base64 media in a JSON
  response; the engine lifts them out at settle, so a multi-MB MP4 becomes a
  descriptor instead of run output.
- **The media descriptor** `{ "$media": { contentType, byteLength, base64?, url? } }`
  is what hooks and run output see for bytes (base64 inlined only ≤ 64 KiB).
- **The artifact port** `EngineCtx.artifacts.put(bytes, contentType) → url` —
  present ⇒ every binary output offloads and the descriptor carries the URL;
  absent ⇒ inline under the cap and fail closed above it. The effectful
  lifecycle family gets it as `utils.artifacts`, plus `utils.fetchInput(url,
  {maxBytes})` for the "public URL in" contract.
- **ENGINE_VERSION 0.5.0 → 0.6.0** (minor) with a new `schema.media_since`
  fact that floors ONLY docs declaring media — every existing doc's
  `minEngineVersion` and every compiled byte stay identical.

## Capabilities

Deltas to `connector-schema`, `connector-compiler`, `connector-engine`.

## Non-goals

Streaming a binary response through to the caller (the engine still materializes
bytes; a stream API is a later change), resumable/chunked uploads, redirect
FOLLOWING on media fetches, DNS-rebinding defence in the engine (the guard is
static; the hosted Relay is the enforcement point — D50), request-side
`Content-Disposition` filename derivation from the source URL, and porting any
provider (the ~30 blocked endpoints land as connector-only changes on this
machinery).

## Impact

Contract surface: doc format (two additive optional fields), the transport port
body/response shapes, the lifecycle utils ABI, one new config fact and two new
caps ⇒ engine MINOR bump (0.6.0) and three new `version:check` contract paths.
Existing connectors: defs, docs, fixtures and fns byte-untouched — a doc that
declares no media compiles and runs exactly as before (asserted by a
bundle-identity task in tasks.md §7).
