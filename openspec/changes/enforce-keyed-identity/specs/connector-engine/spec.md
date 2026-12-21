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

### Requirement: The ownership window answers only the rows a query names
`utils.resources.owned` SHALL return only the rows whose resource equals the query's resource and, when the query names an externalId, whose externalId equals it, whatever more the reader returns. The engine's own gate SHALL read through the same window.

#### Scenario: A hook looks up one instance
- **WHEN** a hook queries an externalId and the reader returns another instance first and the named one second
- **THEN** the hook gets only the named instance, and its request targets that instance

#### Scenario: A hook checks an instance it does not own
- **WHEN** a hook queries an externalId the workspace does not own and the reader returns other rows of that resource
- **THEN** the hook gets no rows

#### Scenario: A hook lists its instances
- **WHEN** a hook queries a resource without an externalId
- **THEN** it gets every row of that resource the reader returns, and no row of another resource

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

#### Scenario: The teardown belongs to the poll tick
- **WHEN** a poll finds ownership lost and its teardown settles or is UNRESOLVED
- **THEN** that tick's timing counts from the poll's start, the ownership read included, as one attempt

#### Scenario: A direct poll with no run handle
- **WHEN** a host polls without a run handle and the teardown does not settle
- **THEN** the run handle on `OWNERSHIP_LOST` is the one the stop hook received

#### Scenario: Another run's error as the abort reason
- **WHEN** a caller aborts a run's nap with another run's `OWNERSHIP_LOST`
- **THEN** the run stops its own job once and rethrows that error, since only the `OWNERSHIP_LOST` its own poll threw skips its cleanup

### Requirement: A failed read does not skip teardown
stop SHALL run the stop hook even when its lenient resource read fails, without instances as when every row is gone, and SHALL log that failure apart from a failure of the hook.

#### Scenario: The resource read fails at stop
- **WHEN** stop's lenient read rejects after a run lost ownership, failed a poll, timed out or was aborted
- **THEN** the stop hook runs once without instances and the run ends with that path's own outcome

### Requirement: A throwing logger changes no outcome
The engine SHALL drop a log line the host logger fails to write, for its own lines and for every hook's `ctx.logger`. A throwing host logger SHALL NOT change a settlement, a teardown's verdict, a hook's result, or the error a run throws.

#### Scenario: The host logger throws during a teardown
- **WHEN** the host logger throws at warn and error while a run that lost ownership, failed a poll, timed out or was aborted is torn down
- **THEN** the job is still stopped once and the caller gets that path's own outcome, not the logger's error

#### Scenario: The host logger throws while a run settles
- **WHEN** the host logger throws while a hook logs or while the engine warns that the vendor's usage claim disagrees with its own
- **THEN** the run settles as it does with a logger that works
