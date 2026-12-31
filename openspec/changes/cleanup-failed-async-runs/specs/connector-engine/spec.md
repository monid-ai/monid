# connector-engine delta

## ADDED Requirements

### Requirement: Best-effort cleanup after orchestration failure
After a RUNNING result, run SHALL attempt stop once with the last known state and the same run handle when sleep or poll throws, log the stop verdict with externalRunId and runId, and rethrow the original error. run SHALL NOT retry a failed poll.

#### Scenario: Poll failure
- **WHEN** a submitted job cannot be polled, even with a retriable error
- **THEN** stop is attempted once, the poll is not repeated, and the poll error is preserved

#### Scenario: Interrupted sleep
- **WHEN** sleep rejects between ticks
- **THEN** stop is attempted and the sleep error is preserved even if cleanup fails

#### Scenario: A metered job left unresolved
- **WHEN** the stop after a failed run returns UNRESOLVED
- **THEN** an error-level log names the externalRunId and the runId
