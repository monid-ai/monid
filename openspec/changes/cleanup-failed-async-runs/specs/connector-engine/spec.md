# connector-engine delta

## ADDED Requirements

### Requirement: Best-effort cleanup after orchestration failure
After a RUNNING result, run SHALL poll again after a retriable poll failure, up to 3 attempts within runMs. When a poll fails for good or sleep throws, run SHALL attempt stop once with the last known state and the same run handle, log the stop verdict with externalRunId and runId, and rethrow the original error.

#### Scenario: Transient poll failure
- **WHEN** a poll throws a retriable error and a later attempt succeeds
- **THEN** the run continues and stop is not attempted

#### Scenario: Poll fails for good
- **WHEN** a poll throws a non-retriable error, or a retriable one on the third attempt
- **THEN** stop is attempted once and the poll error is preserved

#### Scenario: Interrupted sleep
- **WHEN** sleep rejects between ticks
- **THEN** stop is attempted and the sleep error is preserved even if cleanup fails

#### Scenario: A metered job left unresolved
- **WHEN** the stop after a failed run returns UNRESOLVED
- **THEN** an error-level log names the externalRunId and the runId
