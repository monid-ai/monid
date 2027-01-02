# ohfax-connector (delta)

## ADDED Requirements

### Requirement: A delivered fax costs 2.00
`ohfax#send` SHALL be PER_CALL at 2.00 `default` and SHALL complete with 200
only when Oh Fax reports `delivered`.

#### Scenario: Delivered
- **WHEN** the fax reaches `delivered`
- **THEN** usage is `{credits: {default: 2}, evidence: {CALL: 1}}`

#### Scenario: Not delivered
- **WHEN** the fax reaches `failed` or `refunded`
- **THEN** the run completes with 422, Oh Fax's code and reason, and zero usage

### Requirement: One run sends at most one fax
`ohfax#send` SHALL send with the run id as `Idempotency-Key`, and SHALL repeat
the same send while its answer is unknown.

#### Scenario: A lost answer
- **WHEN** the send fails in transit, or answers 429, 5xx or
  `idempotent_request_in_flight`
- **THEN** the run stays open and the next poll repeats it under the same key

### Requirement: The shared account stays private
Errors about the key or its balance SHALL reach callers as
`provider_unavailable`.

#### Scenario: Insufficient balance
- **WHEN** Oh Fax answers 402 `insufficient_credit` with `balance_cents`
- **THEN** the output carries neither the code nor the balance
