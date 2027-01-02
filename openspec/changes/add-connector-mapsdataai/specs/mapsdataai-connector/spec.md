# mapsdataai-connector (delta)

## ADDED Requirements

### Requirement: MapsData provider definition
The mapsdataai provider SHALL declare name `mapsdataai`, `request.baseUrl`
`https://mapsdata.ai/api/v1`, auth `presets.auth.bearer()`, timeouts
15 s / 30 s, one credit pool `default` ("US dollars"), and a
provider-level `usage.model` of FREE. `mapsdataai#jobs` SHALL override the
model with PER_UNIT `RESULT`, $0.0019 per email delivered.

#### Scenario: A vendor error is data, zero usage
- **WHEN** any endpoint answers non-2xx with `{error: {code, message}}`
- **THEN** the run completes with that status, `isProviderError` true,
  usage `{credits: {}, evidence: {}}`, and the output carries `message`,
  `code` and `raw`

#### Scenario: An error about the platform's account is not the caller's
- **WHEN** any endpoint answers 402 with code `lead_limit_reached` or
  `org_past_due`, or 403 with `org_cancelled` or `org_blocked`
- **THEN** the run completes 402, with a vendor 403 kept as
  `providerHttpStatus`; the output is exactly `message` "The provider is
  temporarily unavailable. Please try again later." and `code`
  `billing_required`, with nothing of the vendor body; usage is zero and the
  vendor's code is logged as an error

### Requirement: Scrape job
`mapsdataai#jobs` SHALL submit `POST /jobs` with an `Idempotency-Key`
derived from the run id, poll `GET /jobs/{id}` until the status is
terminal, and on `completed` output the job with the signed link to its
emails-only CSV. It SHALL NOT fetch the file. It SHALL bill `email_count`.
`total_limit` SHALL be required, from 1 to 50,000. It SHALL read the job
once a minute.

#### Scenario: Exactly one of states and cities
- **WHEN** the body has both `states` and `cities`, neither, or an empty one
- **THEN** the run is refused as INVALID_INPUT before any request

#### Scenario: The submit always states what total_limit counts
- **WHEN** the body has no `limit_basis`
- **THEN** the submit sends `limit_basis` `emails`; a given one is sent as is

#### Scenario: A completed scrape settles on the vendor meter
- **WHEN** the job completes with `email_count` 2 and its CSV link
- **THEN** output `download_urls` is `{csv: <link>}` beside
  `download_urls_expire_at`, and usage is
  `{credits: {default: 0.0038}, evidence: {RESULT: 2}}`

#### Scenario: The output leaves out what is not the caller's
- **WHEN** a job or a dry run's plan is returned
- **THEN** it has no `id`, `downloads`, `total_limit`,
  `requested_total_limit`, `clamped_to_allowance` or link other than
  `download_urls.csv`, and no `stop_reason` when that is
  `plan_limit_reached`; every other field is as MapsData sent it

#### Scenario: The submit's warnings reach the caller
- **WHEN** the submit's answer carries `warnings`
- **THEN** the output of the finished or stopped run carries them

#### Scenario: Transient reads keep the run alive
- **WHEN** a status read is lost in transit, answers 408, 425, 429 or a 5xx,
  or carries a status MapsData does not document, or a completed job with
  emails carries no CSV link yet
- **THEN** the run stays RUNNING and settles on a later tick

#### Scenario: No emails, no charge
- **WHEN** the job completes with `email_count` 0
- **THEN** the run completes 200 without waiting for a link, and nothing
  bills

#### Scenario: A count that cannot be read bills nothing
- **WHEN** the job completes with `email_count` missing, null, a string,
  negative or fractional
- **THEN** the run completes 200 with the job, nothing bills, and a warning
  is logged

#### Scenario: Billed rows without a file are not charged
- **WHEN** the job completes with a non-zero `email_count` but
  `downloads.csv` false, or with `export_error` set
- **THEN** the run completes as a synthesized 500 over a provider 200 with
  code `export_failed`, zero usage, and the job is not in the output; the
  count and `export_error` are logged as an error

#### Scenario: A failed scrape is zero-billed
- **WHEN** a poll reads the job `failed` or `cancelled`
- **THEN** the run completes as a synthesized 500 over a provider 200,
  zero usage, with code `job_failed` or `job_cancelled` and the vendor's
  `error_message` as the public message, or "The scrape ended <status>."

#### Scenario: A dry run bills nothing
- **WHEN** the body carries `dry_run: true`
- **THEN** the submit's 200 plan settles the run at once and nothing bills

### Requirement: A stop settles what was delivered
Stopping `mapsdataai#jobs` SHALL cancel the job, read it until it ends, and
settle it as a finished one when there is a CSV to hand over.

#### Scenario: A stopped scrape that delivered emails
- **WHEN** the job reads `cancelled` with `email_count` 2 and its CSV link
- **THEN** the stop answers COMPLETED with the link, and usage is
  `{credits: {default: 0.0038}, evidence: {RESULT: 2}}`

#### Scenario: A stopped scrape with nothing to hand over
- **WHEN** the job reads `cancelled` with no emails, `failed`, or has emails
  but no CSV for them
- **THEN** the stop answers STOPPED_UNSETTLED, nothing bills, and a lost CSV
  is logged as an error

#### Scenario: A job that finished before the stop
- **WHEN** the job reads `completed` with `email_count` 0
- **THEN** the stop answers COMPLETED with the job and nothing bills

#### Scenario: Lost calls do not end the stop
- **WHEN** the cancel or a read is lost in transit or answers 503
- **THEN** the stop goes on, the cancel is sent again, and every round still
  reads the job, the last one included

#### Scenario: A job that does not end in time
- **WHEN** the job has not settled after 9 reads, 5 seconds apart
- **THEN** the stop answers UNRESOLVED

### Requirement: Free lookups
The connector SHALL provide `GET /categories` (`q` required),
`GET /categories/validate` (`name` required) and `GET /regions`, all FREE.
Each SHALL take an optional `country`, one of us, ca, uk, au, eu, as
`mapsdataai#jobs` does.

#### Scenario: Resolving a category is free
- **WHEN** `GET /categories/validate?name=plumbers&country=ca` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}` and the output carries
  `canonical`

### Requirement: Shared-workspace isolation
The connector SHALL NOT expose any endpoint that reads, downloads, lists or
cancels a job by id, nor `client_id` or `list_name` on the submit body.

#### Scenario: A field of the shared workspace is refused
- **WHEN** a `mapsdataai#jobs` body carries `client_id` or `list_name`
- **THEN** the run is refused as INVALID_INPUT before any request
