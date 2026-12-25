# pullinsights-connector (delta)

## ADDED Requirements

### Requirement: One job lifecycle for every endpoint
The provider SHALL submit `POST /v1/jobs` with an idempotency key derived from
the run id, then poll `GET /v1/jobs/{id}` until the job leaves `accepted` and
`running`.

#### Scenario: A result is found
- **WHEN** the job completes with `data_found: true`
- **THEN** the run returns 200 with the result and bills one call, and the
  output carries no contact details

### Requirement: Unsuccessful runs bill nothing
The provider SHALL settle every run without data as a non-2xx status.

#### Scenario: Nothing found
- **WHEN** the job completes with `data_found: false`
- **THEN** the status is 404 and usage is `{credits: {}, evidence: {}}`

#### Scenario: Job failed or cancelled
- **WHEN** the job status is `failed` or `cancelled`
- **THEN** the status is 502 and usage is `{credits: {}, evidence: {}}`

### Requirement: Stop cancels queued jobs only
`lifecycle.stop` SHALL cancel the job, and SHALL report `UNRESOLVED` when the
vendor refuses because the job is already running.

#### Scenario: Cancel refused
- **WHEN** the cancel call returns a non-2xx status
- **THEN** the stop outcome is `UNRESOLVED`
