# json2video-connector (delta)

## ADDED Requirements

### Requirement: JSON2Video provider definition
The json2video provider SHALL declare name `json2video`, `request.baseUrl`
`https://api.json2video.com`, auth `presets.auth.header("x-api-key")`, the
category `video-generation`, one credit pool `default` in JSON2Video credits,
and a provider-level `output.fromError`. No answer SHALL pass on a fact about
the operator's own JSON2Video account: its balance, plan or key.

#### Scenario: An account refusal is neutral
- **WHEN** JSON2Video refuses a call for the account's credits, suspension or
  key
- **THEN** the output is `{error: "provider_unavailable", message,
  retryable: true}` and usage is zero

### Requirement: Reels endpoint
`json2video#v2/reels` SHALL submit `POST /v2/reels` with `type: "photo"` and
`client_request_id` set to the run id, poll `GET /v2/reels/{id}`, settle 200 on
`done`, and settle a zero-billed 500 on `error` or `waiting`.

#### Scenario: A finished reel bills what JSON2Video charged
- **WHEN** the reel ends `done` with `credits: {charged: 100, refunded: 0}`
- **THEN** usage credits are `{default: 100}` and the output is the reel

#### Scenario: An unanswered submit is resent
- **WHEN** the submit fails in transit or answers 408 or 5xx
- **THEN** the next tick sends the same body and `client_request_id` again

### Requirement: Render endpoint
`json2video#v2/movies` SHALL submit `POST /v2/movies`, poll
`GET /v2/movies?project={id}&format=simple`, settle 200 on `done` and a
zero-billed 500 on `error`, and SHALL NOT resend an unanswered submit.

#### Scenario: The claim is the movie's consumed credits
- **WHEN** the movie ends `done` with `consumed_credits` of 5 and 10
- **THEN** usage credits are `{default: 15}`

#### Scenario: The estimate holds the ceiling when the length is unknown
- **WHEN** any scene has no positive `duration`, or iterates
- **THEN** the estimate is 1800 seconds
