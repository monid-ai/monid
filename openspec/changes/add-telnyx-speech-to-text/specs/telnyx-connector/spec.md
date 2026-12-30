# telnyx-connector (delta)

## ADDED Requirements

### Requirement: Speech-to-text endpoint
The connector SHALL provide `POST /ai/audio/transcriptions` as
`telnyx#ai/audio/transcriptions`, category `speech`, timeouts 300 s / 300 s,
with a strict body: `file_url` (an http or https URL) and `model`
(`distil-whisper/distil-large-v2` or `openai/whisper-large-v3-turbo`)
required; `language` (two lowercase letters) optional; `response_format` the
constant `verbose_json`, defaulted when omitted. Usage SHALL be PER_UNIT in
`SECOND`, 0.00005 from pool `default` per second, with no
`usage.consolidate`. The estimate SHALL be 7,200 seconds, and the evidence
SHALL be the response's `duration` rounded to the nearest second.

#### Scenario: A transcription bills its length
- **WHEN** the service answers 200 with `text` and `duration` 11
- **THEN** usage evidence is `{SECOND: 11}` and credits are 11 x 0.00005
  from `default`
- **AND** the output is the response body unchanged

#### Scenario: A 200 without a length fails
- **WHEN** a 200 has no numeric `duration` or no `text`
- **THEN** the run fails instead of settling at zero

#### Scenario: A link that cannot be fetched bills nothing
- **WHEN** `file_url` redirects, is missing, or serves more than 100 MB
- **THEN** the service answers 400, usage is zero, and `message` is the
  service's `error.message`, which names the link or the size

#### Scenario: Other models and formats fail before the wire
- **WHEN** the body carries another model, `response_format: "json"`,
  `model_config`, or an undeclared key
- **THEN** the run fails INVALID_INPUT and no request is sent
