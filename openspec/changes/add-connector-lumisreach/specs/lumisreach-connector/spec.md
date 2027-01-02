# lumisreach-connector (delta)

## ADDED Requirements

### Requirement: One guarded call per run
`v1/quick/ai-calls` SHALL accept exactly one `+1` number in E.164 form and
SHALL pin the AI disclosure as the opening words, `retry_attempts: 0`,
`voicemail_enabled: false`, `record: false` and `language: "en"`. Callers
SHALL NOT be able to set those fields, `from_number` or `contact_name`.

#### Scenario: A caller tries to loosen a guard rail
- **WHEN** the body carries `retry_attempts`, `record` or a second number
- **THEN** the run is rejected as INVALID_INPUT and nothing is dialed

### Requirement: Placed calls bill, unplaced calls do not
Usage SHALL be $0.20 for a placed call plus $0.20 per minute of
conversation by the second. A target that ends without a call id SHALL
complete as 409 over the provider's 200 with zero usage.

#### Scenario: Ninety seconds of conversation
- **WHEN** the call record reports `duration_seconds: 90`
- **THEN** usage is $0.50

#### Scenario: Nobody answers
- **WHEN** the target ends `no_answer` with a call id
- **THEN** usage is $0.20

#### Scenario: The person opted out
- **WHEN** the target ends `opted_out` without a call id
- **THEN** the run completes 409 `call_not_placed` and bills nothing

### Requirement: Stop never hides a live call
Stop SHALL cancel the action and SHALL report UNRESOLVED, because a call
already connected runs on and is billed.

#### Scenario: Stopped while ringing
- **WHEN** the run is stopped after the dial
- **THEN** the cancel is sent once and the host reconciles the charge
