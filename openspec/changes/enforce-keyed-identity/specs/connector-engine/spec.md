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
