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
When a poll's keyed ownership gate misses after start, the engine SHALL stop the job once, through stop's lenient gather, and SHALL return the run that teardown settled. If it does not settle, the engine SHALL throw `OWNERSHIP_LOST` with the stop verdict, the last state and the run handle that teardown used, and SHALL NOT stop the job again. A miss before start SHALL stay a 404 free of upstream IO.

#### Scenario: Resource released mid-run
- **WHEN** start ran with the row owned and a later poll's reader returns no matching row
- **THEN** stop runs once and the run returns what stop settled

#### Scenario: A host polls directly
- **WHEN** a host calls poll after ownership is lost
- **THEN** the same teardown runs and poll returns the settled run

#### Scenario: The teardown does not settle
- **WHEN** stop reports UNRESOLVED, the stop hook fails, or the endpoint has no stop hook
- **THEN** run and poll throw `OWNERSHIP_LOST` with the stop verdict, the last state and the run handle
- **AND** the job was stopped once, even when the host logger throws

#### Scenario: A direct poll with no run handle
- **WHEN** a host polls without a run handle and the teardown does not settle
- **THEN** the run handle on `OWNERSHIP_LOST` is the one the stop hook received

#### Scenario: Another run's error as the abort reason
- **WHEN** a caller aborts a run's nap with another run's `OWNERSHIP_LOST`
- **THEN** the run stops its own job once and rethrows that error, since only the `OWNERSHIP_LOST` its own poll threw skips its cleanup

### Requirement: A failed read or a throwing logger does not skip teardown
stop SHALL run the stop hook even when its lenient resource read fails, without instances as when every row is gone, and SHALL log that failure apart from a failure of the hook. A host logger that throws SHALL NOT change a teardown's verdict, nor replace the error of a run that times out or loses ownership.

#### Scenario: The resource read fails at stop
- **WHEN** stop's lenient read rejects after a run lost ownership, failed a poll, timed out or was aborted
- **THEN** the stop hook runs once without instances and the run ends with that path's own outcome

#### Scenario: The host logger throws
- **WHEN** the host logger throws at warn and error during any of those teardowns
- **THEN** the job is still stopped once and the caller gets that path's own outcome, not the logger's error
