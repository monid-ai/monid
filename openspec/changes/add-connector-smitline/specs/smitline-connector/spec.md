# smitline-connector (delta)

## ADDED Requirements

### Requirement: Smitline provider definition

The smitline provider SHALL declare name `smitline`, `request.baseUrl`
`https://app.smitline.com/v1`, bearer auth and one `default` credit pool
labelled "US dollars".

#### Scenario: Catalog surface

- **WHEN** the bundle is compiled
- **THEN** exactly `smitline#join-meeting` (Join Meeting) exists, a `POST` to
  `/calls` under `meetings`

### Requirement: The run is the meeting

`join-meeting` SHALL stay RUNNING from a successful start until Smitline
reports `completed`, `failed` or `canceled`. Stopping the run SHALL ask
Smitline to leave.

#### Scenario: A meeting that ends

- **WHEN** Smitline was in the meeting for 630 s and charged $1.575
- **THEN** usage is `{credits: {default: 1.575}, evidence: {SECOND: 630}}` and
  the output carries the outcome, summary, decisions, action items, open
  questions and transcript

#### Scenario: Nobody lets it in

- **WHEN** the call ends `failed` and `not_charged`
- **THEN** the run is a 200 with `status` `failed` and the reason, and usage is
  `{credits: {}, evidence: {SECOND: 0}}`

#### Scenario: The run is stopped

- **WHEN** the host stops the run and the charge settles within 90 s
- **THEN** the stop is COMPLETED with the report and the charge, and otherwise
  UNRESOLVED

### Requirement: A charge in flight is waited for

A finished call whose `charge.status` is neither `charged` nor `not_charged`
SHALL be read up to 24 more times, 5 s apart, and then bill
`usage.voiceSeconds`.

#### Scenario: The charge never settles

- **WHEN** 24 more reads all say `pending`
- **THEN** the run completes and bills the seconds in the meeting

### Requirement: The hold is capped by the caller

`maxMinutes` SHALL be required, 1 to 240. The estimate SHALL be 60 s at
admission, then the elapsed seconds, never above `maxMinutes`.

#### Scenario: Time in the lobby

- **WHEN** a run with `maxMinutes` 30 has been running for 3 hours
- **THEN** the estimate is 1800 s

### Requirement: Workspaces stay apart on the pooled account

Every brief SHALL carry a `task.id` of its run's own: `monid-` + the run id when
that is 1 to 58 lowercase letters, digits and dashes, and otherwise `monid-h-` +
a 128-bit hash of it. Outputs SHALL hold only allowlisted
fields, and errors only `message` and `error_code`.

#### Scenario: Another run is in the meeting

- **WHEN** Smitline answers 409 `call_in_progress` naming the other run's call
- **THEN** the run is a 409 `call_in_progress` without that call's id

### Requirement: A retried start never joins twice

`start` SHALL first read `GET /calls?task=<task.id>`. A call there whose
`brief.task.id` is the run's own SHALL become the run's call, whatever its
status, and nothing is placed. An answer other than 200 SHALL place nothing and
answer 503 `provider_unavailable`.

#### Scenario: The first try's answer was lost

- **WHEN** a run's start is retried after its first call has already ended
- **THEN** the run takes up that call, with its report and its charge

### Requirement: The account's refusals read neutrally

A refused start other than a 422, `meeting_platform_unavailable` or
`call_in_progress` SHALL answer 503 `provider_unavailable` at zero usage, the
vendor status kept and an ERROR logged.

#### Scenario: The account has no credit

- **WHEN** Smitline answers 402 with the account's balance and wallet link
- **THEN** the output is `{message, error_code: "provider_unavailable"}` with
  neither in it
