# json2video-connector (delta)

## ADDED Requirements

### Requirement: JSON2Video provider definition
The json2video provider SHALL declare name `json2video`, `request.baseUrl`
`https://api.json2video.com`, auth `presets.auth.header("x-api-key")`, the
category `video-generation`, one credit pool `default` in JSON2Video credits,
and a provider-level `output.fromError`. No answer SHALL pass on a fact about
the operator's own JSON2Video account: its balance, plan or key.

#### Scenario: An account refusal is neutral
- **WHEN** JSON2Video refuses a call for the account's credits, suspension,
  key, plan quota or plan resolution
- **THEN** the output is `{error: "provider_unavailable", message,
  retryable: true}` and usage is zero

### Requirement: Reels endpoint
`json2video#v2/reels` SHALL accept exactly one of `idea` or `script`, submit
`POST /v2/reels` with `type: "photo"` and `client_request_id` derived from the
run id (for every id: its first 47 characters, `-`, and two 32-bit FNV-1a
hashes of the whole id, offset bases `0x811c9dc5` and `0x050c5d1f`, prime
`0x01000193`, each as 8 lowercase hex digits), poll `GET /v2/reels/{id}`, settle 200 on `done`, and settle a zero-billed
500 on `error` or `waiting`.

#### Scenario: No two run ids share a key
- **WHEN** two run ids are longer than 64 characters and share their start, or
  one run id is the other's key
- **THEN** their `client_request_id` values differ, and none is longer than 64
  characters

#### Scenario: A finished reel bills what JSON2Video charged
- **WHEN** the reel ends `done` with `credits: {charged: 100, refunded: 0}`
- **THEN** usage credits are `{default: 100}` and the output is the reel

#### Scenario: An unanswered submit is resent
- **WHEN** the submit fails in transit or answers 408 or 5xx
- **THEN** the next tick sends the same body and `client_request_id` again

### Requirement: Render endpoint
`json2video#v2/movies` SHALL submit `POST /v2/movies`, poll
`GET /v2/movies?project={id}&format=simple`, settle 200 on `done` and a
zero-billed 500 on `error`, and SHALL NOT resend an unanswered submit. It
SHALL send every voice element, every element whose `type` is a placeholder,
and every element or `preload` item (movie or scene level) that names a
`connection`, with `connection: "none"`, and drop `save-to-media`, so no call
reaches the operator's saved third-party keys or media library. A 401 on submit
SHALL end as `code: "account_refused"`, which the provider maps to
`provider_unavailable`.

#### Scenario: The operator's saved keys are out of reach
- **WHEN** a voice element has no `connection`, or any element names one
- **THEN** it is submitted with `connection: "none"`

#### Scenario: The claim is the movie's consumed credits
- **WHEN** the movie ends `done` with `consumed_credits` of 5 and 10
- **THEN** usage credits are `{default: 15}`

#### Scenario: The estimate holds the ceiling when the length is unknown
- **WHEN** any scene has no positive `duration`, or iterates
- **THEN** the estimate is 1800 seconds
