# Tasks: add-connector-function-voice

## 1. Provider + schemas

- [x] 1.1 provider.ts: Bearer auth, baseUrl, 120 s / 130 s, USD pool,
      receipt claim, evidence, estimate from the audio
- [x] 1.2 schema/inputs.ts: strict mirror of the JSON request

## 2. Endpoints (2)

- [x] 2.1 dictate: model pinned, PER_UNIT SECOND at $0.49/h
- [x] 2.2 transcribe: model pinned, PER_UNIT SECOND at $0.39/h

## 3. Fixtures + tests

- [x] 3.1 Recorded 401 (unknown key), 402 (no payment method) and 400
      (unsupported audio) on 2026-11-30
- [x] 3.2 Synthetic 200s (minimum, millisecond mismatch, verbose_json)
      and 502 from the published schemas
- [x] 3.3 Tests: estimate (WAV, padded WAV, stereo 44.1 kHz, PCM, M4A,
      bytes over `format`), wire body and auth, strict schema, four
      error envelopes, interning, live gated on
      FUNCTION_VOICE_CREDENTIALS_API_KEY
- [ ] 3.4 Replace the synthetic 200s via `deno task record`

## 4. Wiring + docs

- [x] 4.1 ids.lock.json: the two ids
- [x] 4.2 OpenSpec proposal / design / spec / tasks
- [x] 4.3 Verify: fmt · lint · check · test · double-compile ·
      version:check · catalog smoke
