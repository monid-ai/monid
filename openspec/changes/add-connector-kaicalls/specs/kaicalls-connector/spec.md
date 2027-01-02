# kaicalls-connector

## ADDED Requirements

### Requirement: One run places at most one call

The connector SHALL send the run id as the idempotency key on every attempt to
place the call.

#### Scenario: a duplicate is already in flight

- **WHEN** KaiCalls answers `in_progress`
- **THEN** the same request is sent again under the same key
- **AND** the run follows the first call

#### Scenario: KaiCalls cannot say whether the call went out

- **WHEN** KaiCalls answers `outcome_unknown`, or never returns a call id
- **THEN** the run throws rather than settling as a free error

#### Scenario: a gateway answers instead of KaiCalls

- **WHEN** placing the call returns a 5xx with no error code
- **THEN** the same request is sent again under the same key
- **AND** the run throws if no attempt says whether the call was placed

#### Scenario: a placed call cannot be read

- **WHEN** reading the call fails, including with a 401 or 404
- **THEN** the run keeps polling, and throws after twelve failures in a row
- **AND** it never settles as a free error

### Requirement: Calls that do not connect are free

The connector SHALL count zero seconds for a call under five seconds, not
answered, busy, or never connected.

#### Scenario: nobody picks up

- **WHEN** the call ends with `customer-did-not-answer`
- **THEN** the run completes with zero usage

### Requirement: Nothing from the shared account reaches a caller

The connector SHALL return only the call id, status, summary, end reason and
duration, and SHALL word refusals itself, so no
account id, billing link, workspace limit or other call appears in an error.

#### Scenario: the operator's account needs credit

- **WHEN** KaiCalls answers 402
- **THEN** the caller sees `provider_unavailable` and no link
