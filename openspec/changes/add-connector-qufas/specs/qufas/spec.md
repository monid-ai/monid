## ADDED Requirements

### Requirement: Fixed model identity

Each endpoint SHALL select its own model and send only the corresponding Qufas
request. The transport SHALL supply the bearer credential.

#### Scenario: An attempted model override

- **WHEN** a request supplies a different model in its body
- **THEN** validation rejects it before dispatch.

### Requirement: Media lifecycle

Pending jobs SHALL retain the Qufas job ID and only poll that ID.

#### Scenario: A transient error interrupts polling

- **WHEN** a video lookup returns 503
- **THEN** the tick fails and the next poll repeats the GET without another POST.

### Requirement: Metering

The connector SHALL use the USD receipt when present and derive charges from
verified quantities otherwise.

#### Scenario: Standard delivery for a Prime request

- **WHEN** a Wan Prime job reports Wan Standard delivery
- **THEN** Standard seconds are counted and the returned debit takes precedence.
