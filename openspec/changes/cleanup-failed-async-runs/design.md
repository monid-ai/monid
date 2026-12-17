# Design

Submission is never retried. Poll is read-only, so a retriable poll failure (`EngineError.retriable`) polls again with the last good state: up to 3 attempts in total, waiting the poll interval and then double. This is the hosted poll activity's retry policy. Every wait still fits inside runMs, and a retry whose wait reaches the deadline takes the timeout path instead of polling past runMs.

A non-retriable poll error, a third failed attempt, or a failed or aborted sleep ends the run. Stop is attempted once with the last good state and the stable run handle. A log line records the stop verdict with externalRunId and runId, at error level when the verdict is UNRESOLVED and at warn otherwise. The original error is rethrown even when stop fails. As on the hosted PROVIDER_POLL_ERROR path, a stop result is not returned as the run's result: the run fails unbilled and the log keeps the trace. The timeout path is unchanged and shares the log fields.

No schema or hook ABI changes are needed. Cleanup remains best effort; vendor cancellation can fail, and direct phase API users remain responsible for orchestration.
