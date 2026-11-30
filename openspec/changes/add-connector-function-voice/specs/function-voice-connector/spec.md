# function-voice-connector (delta)

## ADDED Requirements

### Requirement: Function provider definition
The function-voice provider SHALL declare name `function-voice`,
`request.baseUrl` `https://functionvoice.ai/api`, auth
`presets.auth.bearer()`, timeouts 120 s / 130 s, one credit pool
`default` ("US dollars"), a `consolidate` that claims `$.usage.cost` and
removes `$.usage` from the output, an `evidence` counting `SECOND` as
`max($.usage.seconds, 10)`, and an `estimate` that reads the length off
the audio (design D3).

#### Scenario: A short clip settles at the minimum
- **WHEN** Dictate answers 200 with `usage: {seconds: 6.07, cost:
  0.0013611111}`
- **THEN** usage is `{credits: {default: 0.0013611111}, evidence:
  {SECOND: 10}}` with no mismatch
- **AND** the output is `{text}` without `usage`

#### Scenario: Millisecond billing beside the whole-second fold
- **WHEN** Transcribe answers 200 with `usage: {seconds: 42.37, cost:
  0.0045900833}`
- **THEN** `credits.default` is 0.0045900833 and
  `mismatch.derived.default` is 43 × 0.39 / 3600

#### Scenario: A refusal is data, zero usage
- **WHEN** either endpoint answers 400, 401, 402 or 502
- **THEN** the run completes with `isProviderError` true, usage
  `{credits: {}, evidence: {}}`, and the error envelope unchanged

### Requirement: Two endpoints, model pinned
The connector SHALL provide `function-voice#v1/audio/dictate`
(`function/dictate-1.2`, $0.49/h) and
`function-voice#v1/audio/transcribe` (`function/transcribe-1.2`,
$0.39/h), both `POST /api/v1/audio/transcriptions`, category `speech`,
each `PER_UNIT · SECOND` at its hourly price / 3600. The body SHALL be
strict: `input_audio {data, format: wav|m4a|pcm}` required; `language`,
`keyterms` (≤1,000, each ≤100 characters), `sample_rate`
(8000–48000, default 16000), `response_format` (json|verbose_json)
optional. `model` SHALL NOT be a caller field.

#### Scenario: The model is the endpoint's
- **WHEN** a caller sends `model` in the body
- **THEN** the run fails INVALID_INPUT before the wire

#### Scenario: The wire body
- **WHEN** Dictate runs with `input_audio`, `language` and `keyterms`
- **THEN** the request body is those fields, `sample_rate: 16000` and
  `model: "function/dictate-1.2"`, with `Authorization: Bearer <key>`

### Requirement: Estimate from the audio
The estimate SHALL count `SECOND` as the recording's length clamped to
[10, 600]: from the WAV header (walking chunks to `data`), from raw PCM
bytes and `sample_rate`, and 600 for M4A. The bytes, not `format`,
decide.

#### Scenario: A padded WAV
- **WHEN** a 25-second WAV has a 4,008-byte padding chunk before `data`
- **THEN** the estimate is `{SECOND: 25}`
