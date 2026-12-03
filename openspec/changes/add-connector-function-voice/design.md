# Design: add-connector-function-voice

## D1: Two endpoints, one route, the model pinned

Function serves two models on one route and picks by `model`. The
catalog gets one endpoint per model, each pinning
its `model` in `toRequest`, because the two do different jobs and are
priced differently: an agent picks Dictate or Transcribe from
`discover`, and each doc's rate card is a single line. The body schema
is shared (`schema/inputs.ts`) and strict, so a caller-sent `model` is
refused rather than overriding the pin. The mirror leaves out what the
JSON route does not take (`file`, `stream`) and what has a better home
(the WebSocket).

## D2: The receipt is the claim; the whole-second fold is the check

Every 200 carries `usage: {seconds, cost}`. `cost` is the dollars
charged for that request: at least 10 seconds at the model's hourly
price, billed by the millisecond. The provider `consolidate` plucks the
`usage` node and claims `cost` (the exa posture), so the run settles at
exactly what Function charged.

The rate card is `PER_UNIT · SECOND` and the evidence is
`max(seconds, 10)`. The engine folds `ceil(quantity / every)`, and
`every` is a whole number, so the fold bills whole seconds while
Function bills milliseconds: the fold is up to one second above the
claim, which then rides out as `usage.mismatch.derived`. A clip of a
whole number of seconds (and anything under 10 s) agrees exactly.
Pricing by the second keeps the doc in the unit the vendor publishes
($ per hour, per second) and lets `discover` show the rate; no `Unit`
finer than a second exists, and adding one for this would be an engine
change.

## D3: The estimate is read off the audio

The hold must be deduced, not defaulted. The length is in the bytes:

- **WAV**: the header's byte rate and `data` size. The fn walks the
  chunks to `data`, since recorders put padding chunks (JUNK, FLLR,
  LIST) before it, decoding only the bytes it reads straight off the
  base64 (a closed-term fn has no `atob`).
- **Raw PCM**: bytes ÷ (2 × `sample_rate`), with the documented 16 kHz
  default materialized at the binding.
- **M4A**: the duration lives in a box that recorders often write at the
  end of the file, after the sample tables, so the fn holds the
  10-minute most a request may carry (at most $0.082 on Dictate).

The format is decided by the bytes (`RIFF…WAVE`, `ftyp`), the way
Function reads it, not by `format`. Every estimate is clamped to
[10, 600] seconds.

## D4: Errors are data

Function answers every refusal as `{error: {code, message, metadata:
{error_type}}}`. Non-2xx settles at zero (engine rule) and the envelope
rides through unchanged; it carries nothing account-specific. No
`fromError` digest.

## D5: The 200s were recorded against a local worker

The production 402 (`payment_required`) comes after Function has read
the body, the model and the audio, so the wire is proven against
production up to billing. The paid path was recorded with Function's
own API worker run on the recording machine: the same code, with
billing approved by a local stand-in and the request's origin rewritten
at the fetch (the doc's url stays `https://functionvoice.ai`). The
fixtures replay against the doc's url like any other. A production
recording replaces them once a test account can pay.
