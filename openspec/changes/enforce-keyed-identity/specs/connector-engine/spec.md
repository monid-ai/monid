# connector-engine delta

## ADDED Requirements

### Requirement: Exact keyed ownership identity
Keyed ownership gates SHALL require a row whose resource and externalId both equal the target, and SHALL bind that row. A nonmatching result SHALL produce the existing uniform 404 before upstream IO; stop's lenient gather SHALL skip it instead.

#### Scenario: Failure is contained
- **WHEN** the reader returns only unrelated rows
- **THEN** the gate returns 404 without upstream IO

#### Scenario: The exact row is bound
- **WHEN** the reader returns rows of another resource or another externalId alongside the matching row
- **THEN** the run proceeds with the matching row

#### Scenario: Teardown skips a mismatched row
- **WHEN** stop runs and the reader returns only a row with another externalId
- **THEN** the stop fn runs without that resource

### Requirement: Ownership lost after start is torn down
When a poll's keyed ownership gate misses after start, the engine SHALL stop the job once, through stop's lenient gather, and SHALL return the run that teardown settled. If the teardown does not settle, the engine SHALL return the uniform 404 and log where the job was left, at error level when UNRESOLVED. A miss before start SHALL stay free of upstream IO.

#### Scenario: Resource released mid-run
- **WHEN** start ran with the row owned and a later poll's reader returns no matching row
- **THEN** stop runs once and the run returns what stop settled

#### Scenario: A host polls directly
- **WHEN** a host calls poll after ownership is lost
- **THEN** the same teardown runs and poll returns the settled run

#### Scenario: Nothing to settle with
- **WHEN** the endpoint has no stop hook
- **THEN** poll returns the uniform 404 with zero usage
