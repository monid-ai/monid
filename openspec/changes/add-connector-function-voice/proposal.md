# Proposal: add-connector-function-voice

## Why

Function (functionvoice.ai) is speech to text: a recording in, its text
out. Agents meet audio all the time (voice notes, calls, meetings,
messages a person spoke) and the catalog has text-to-speech but nothing
that goes the other way. Function's public API is one synchronous
route, one key, priced in dollars per second of audio, and every answer
states its own charge, so it fits the connector standard with no engine
change.

## What Changes

- **connectors/function-voice**: 2 endpoints on
  `POST https://functionvoice.ai/api/v1/audio/transcriptions`,
  `Authorization: Bearer fn_live_…`, 120 s / 130 s timeouts:
  - `function-voice#v1/audio/dictate`: polished text (fillers, false
    starts and self-corrections resolved, lists laid out).
    `model: "function/dictate-1.2"` pinned in `toRequest`. $0.49 an hour.
  - `function-voice#v1/audio/transcribe`: every word as it was said.
    `model: "function/transcribe-1.2"` pinned. $0.39 an hour.
- **One pool, US dollars.** Each endpoint is `PER_UNIT · SECOND` at its
  hourly price over 3,600. The provider `consolidate` claims the
  answer's `usage.cost` and takes the `usage` receipt out of the output;
  the provider `evidence` counts the receipt's `seconds`, floored at the
  10-second minimum; the provider `estimate` reads the length off the
  audio itself (design D3).
- Inputs mirror the published OpenAPI document's JSON request (design
  D1). `sample_rate` gets its documented 16000 default at the binding.
- Fixtures: the 401, 402 and 400 envelopes are recorded (2026-11-30);
  the 200 and 502 chains are `synthetic-`, shaped from the published
  `Transcription` and `Error` schemas.
- `connectors/ids.lock.json`: the two ids.

## Capabilities

- `function-voice-connector`.

## Non-goals

- The WebSocket stream on the same path (the engine is
  request/response).
- The multipart form of the POST (JSON carries the same fields).
- `GET /api/v1/models` and `GET /api/v1/key`: a price list the doc
  already pins, and the platform key's own spend and limits.

## Impact

New connector tree, two lock lines. No schema or engine change:
`ENGINE_VERSION` unchanged, no new `Unit` (`SECOND` exists), preset,
hook or category leaf (`speech` exists).
