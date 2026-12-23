# connector-engine delta

## ADDED Requirements

### Requirement: Failed stop settlement needs reconciliation
A failed settlement of a COMPLETED stop outcome SHALL return UNRESOLVED with the previous state, its timing counting the stop, regardless of estimate cadence. A successful settlement SHALL remain COMPLETED.

#### Scenario: Failure is contained
- **WHEN** output validation fails while settling completed stop
- **THEN** the host receives UNRESOLVED and the last known run state, with a reason saying the settlement failed

#### Scenario: A stop call that fails on an unmetered doc
- **WHEN** an unmetered doc's stop fn throws before returning an outcome
- **THEN** the result stays STOPPED_UNSETTLED
