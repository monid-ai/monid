## ADDED Requirements

### Requirement: Fixed model identity

Each endpoint SHALL select its own model and send only the corresponding Qufas
request. The transport SHALL supply the bearer credential.

#### Scenario: An attempted model override

- **WHEN** a request supplies a different model in its body
- **THEN** validation rejects it before dispatch.

### Requirement: Media lifecycle

Pending jobs SHALL retain the Qufas job ID and only poll that ID.

#### Scenario: A transient error interrupts polling

- **WHEN** a video lookup returns 503
- **THEN** the tick fails and the next poll repeats the GET without another POST.

### Requirement: Metering

The connector SHALL use the USD receipt when present and derive charges from
verified quantities otherwise.

#### Scenario: Standard delivery for a Prime request

- **WHEN** a Wan Prime job reports Wan Standard delivery
- **THEN** Standard seconds are counted and the returned debit takes precedence.

### Requirement: Bounded read recovery

The local run loop SHALL repeat a failed poll only for explicitly marked
read-only lookup errors. Direct poll calls SHALL still report a failed tick.

#### Scenario: A submitted media job encounters temporary read failures

- **WHEN** a job lookup fails with 408, 429, a server error or a transport error
- **THEN** local run may use up to two extra reads under the same deadline
  with the existing job ID and SHALL NOT resubmit the generation.

### Requirement: Confirmed Flash debit

Both Flash endpoints SHALL require a valid USD debit. A receipt GET SHALL
match the generation ID and model. The connector SHALL retain the completion
during bounded lookup retries and never repeat the paid POST.

#### Scenario: Receipt confirmation remains unavailable

- **WHEN** the three-read budget is exhausted
- **THEN** return a non-retriable reconciliation error identifying the original
  request when available. Do not expose a provisional price as a confirmed debit.

### Requirement: SSE and model-specific inputs

The adapter SHALL parse complete events, preserve split UTF-8 and tool arguments,
and reject malformed tool deltas without retrying the generation.

#### Scenario: Headerless usage event

- **WHEN** the response lacks a request ID header but the final usage event
  supplies a valid request ID
- **THEN** use that ID for the generation lookup. A response header takes precedence.

### Requirement: Explicit cache routing

Only Flash 1214 SHALL accept the optional prompt key and session alias.

#### Scenario: Related turns with JSON or SSE

- **WHEN** the caller supplies a prompt key and session alias
- **THEN** send the key in the JSON body and the alias only in the X-Session-ID
  header of the chat POST. Keep both out of receipt requests and usage estimates.

### Requirement: Throttling and reconciliation

The adapter SHALL distinguish temporary throttling, insufficient credit, monthly
limits and duplicate submissions without issuing another generation.

#### Scenario: A read is throttled

- **WHEN** a retryable lookup receives a numeric Retry-After
- **THEN** honor the delay within the remaining budget or stop with the original
  identifier. Never retry a quota denial or an invalid delay.

### Requirement: Optional output caps

The connector SHALL use the per-model default estimate when the caller omits
the completion limit and SHALL retain validation of explicit limits.

#### Scenario: A caller omits both output aliases

- **WHEN** a chat request contains no output limit
- **THEN** omit the limit on the wire and estimate using the gateway default.

#### Scenario: An invalid bound is supplied

- **WHEN** either Qwen4-Max standard output alias exceeds 131072 or a
  Flash 1214 prompt cache key exceeds 256 UTF-16 units
- **THEN** estimation and execution SHALL reject the request with
  `INVALID_INPUT` before dispatch.

#### Scenario: A read recovers

- **WHEN** a retryable HTTP error or incomplete receipt supplies a delay
- **THEN** each subsequent lookup SHALL honor it within the original budget.
  A completed valid receipt needs no further lookup. The local media runner
  SHALL include recovered poll attempts and active time in its totals while
  preserving the original job ID and excluding backoff time.
