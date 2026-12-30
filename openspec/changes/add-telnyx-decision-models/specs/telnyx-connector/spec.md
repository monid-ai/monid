# telnyx-connector (delta)

## ADDED Requirements

### Requirement: Decision models endpoint
The connector SHALL provide `POST /ai/typesafe/v1/systemone` as
`telnyx#ai/typesafe/v1/systemone`, category `decision-models`, with a strict
body: `state` (string, object or array) and `questions` (1 to 64 named
questions of type `noul`, `choice` or `score`, each with `instructions`)
required; `model` `telnyx/decision-flash` or `telnyx/decision-pro`,
defaulted to `telnyx/decision-flash` when omitted. A `choice` SHALL take 2
to 64 options and a `score` 2 to 64 levels. Usage SHALL be COMPOSITE with
two PER_UNIT `TOKEN` lines from pool `default`: `flash_token` 0.000000035
and `pro_token` 0.0000002, with no `usage.consolidate`. The evidence SHALL
put the response's `usage.input_tokens` on the line of the response's
`model`.

#### Scenario: A Flash request bills its input tokens
- **WHEN** the service answers 200 with `model` `telnyx/decision-flash` and
  `usage.input_tokens` 436
- **THEN** usage evidence is `{flash_token: 436}` and credits are 436 x
  0.000000035 from `default`
- **AND** the output is the response body unchanged

#### Scenario: An omitted model is sent as Flash
- **WHEN** the body has no `model`
- **THEN** the request carries `model: "telnyx/decision-flash"`

#### Scenario: A 200 without a meter fails
- **WHEN** a 200 has no `answers`, no `usage.input_tokens`, or a `model`
  without a rate
- **THEN** the run fails instead of settling at zero

#### Scenario: The estimate is a ceiling
- **WHEN** the endpoint is estimated
- **THEN** each question counts 128, the bytes of `state`, twice the bytes
  of the question, and 16 per option, up to 16,384 on Flash and 262,144 on
  Pro, where each `,`, `:` and bracket counts 5 bytes
- **AND** Pro counts one more read of `state`

#### Scenario: Input past the context bills nothing
- **WHEN** `state` and a question exceed the model's context
- **THEN** the service answers 422, usage is zero, and `message` is the
  gateway's `errors[0].detail`

#### Scenario: An unknown model or key fails before the wire
- **WHEN** the body carries `model: "decision-flash"` or an undeclared key
- **THEN** the run fails INVALID_INPUT and no request is sent
