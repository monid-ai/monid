# vidkraken-connector (delta)

## ADDED Requirements

### Requirement: One async download endpoint
The connector SHALL expose `vidkraken#download`, submitting
`POST https://vidkraken.com/api/v2/download` with the caller's body and
polling `GET https://vidkraken.com/api/v2/download/{jobId}` until the job is
COMPLETED or FAILED. It SHALL NOT declare `lifecycle.stop`.

#### Scenario: Completed download
- **WHEN** the job reaches COMPLETED with a `downloadUrl`
- **THEN** the run succeeds with the status body as output

#### Scenario: Failed download
- **WHEN** the job reaches FAILED with an `errorCode`
- **THEN** the run settles a synthesized 422 with the status body as data
  and zero usage

#### Scenario: Retried submit
- **WHEN** the start tick is retried for the same run
- **THEN** it sends the same `Idempotency-Key`, so no second job is queued

### Requirement: Per-MB billing on the delivered size
The endpoint SHALL bill $0.002 per MB from the dollar pool. The hold SHALL be
the per-format average size; the settle SHALL be `billedBandwidthMb` from
the COMPLETED job.

#### Scenario: Settle on the actual size
- **WHEN** the COMPLETED job reports `billedBandwidthMb: 37`
- **THEN** usage is `{credits: {default: 0.074}, evidence: {CREDIT: 37}}`

#### Scenario: Hold by format
- **WHEN** a caller submits with no `format`
- **THEN** the estimate is 30 MB ($0.06), the `audio` average
