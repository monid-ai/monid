# Design

Catch failures only around sleep and poll after a RUNNING result. Stop is attempted once with the last good state and the stable run handle. A log line records the stop verdict with externalRunId and runId, at error level when the verdict is UNRESOLVED and at warn otherwise. The original error is rethrown even when stop or the log line fails (a throwing host logger, a value String() cannot convert). `engine:run` passes a logger that prints warnings and errors to stderr, so the CLI shows where a job was left; stdout keeps only the JSON result. A stop result is not returned as the run's result: the run fails and the log keeps the trace. The timeout path is unchanged and shares the log fields.

Neither submission nor poll is retried automatically. Poll is not read-only in every connector: cloro sends its paid request from the first poll, without an idempotency key, so a second attempt after a connection reset could pay twice. Retrying polls needs a doc to declare that its poll is safe to repeat; that is left to a follow-up.

No schema or hook ABI changes are needed. Cleanup remains best effort; vendor cancellation can fail, and direct phase API users remain responsible for orchestration.
