# mapsdataai-connector (delta)

## ADDED Requirements

### Requirement: MapsData provider definition
The mapsdataai provider SHALL declare name `mapsdataai`, `request.baseUrl`
`https://mapsdata.ai/api/v1`, auth `presets.auth.bearer()`, timeouts
30 s / 30 s, one credit pool `default` ("MapsData leads"), and a
provider-level `usage.model` of FREE. `mapsdataai#jobs` SHALL override the
model with PER_UNIT `RESULT`, 1 lead per email delivered.

#### Scenario: A vendor error is data, zero usage
- **WHEN** any endpoint answers non-2xx with `{error: {code, message}}`
- **THEN** the run completes with that status, `isProviderError` true,
  usage `{credits: {}, evidence: {}}`, and the output carries `message`,
  `code` and `raw`

#### Scenario: An error about the platform's account is not the caller's
- **WHEN** any endpoint answers non-2xx with code `lead_limit_reached`,
  `org_past_due`, `org_cancelled` or `org_blocked`
- **THEN** the output is exactly `message` "The provider is temporarily
  unavailable. Please try again later." and `code` `billing_required`, with
  nothing of the vendor body; usage is zero and the vendor's code is logged
  as an error

### Requirement: Scrape job
`mapsdataai#jobs` SHALL submit `POST /jobs` with an `Idempotency-Key`
derived from the run id, poll `GET /jobs/{id}` until the status is
terminal, and on `completed` output the job with the signed link to its
emails-only CSV. It SHALL NOT fetch the file. It SHALL bill `email_count`.
`total_limit` SHALL be required, from 1 to 50,000.

#### Scenario: A completed scrape settles on the vendor meter
- **WHEN** the job completes with `email_count` 2 and its CSV link
- **THEN** output `download_urls` is `{csv: <link>}` beside
  `download_urls_expire_at`, and usage is
  `{credits: {default: 2}, evidence: {RESULT: 2}}`

#### Scenario: The output leaves out what is not the caller's
- **WHEN** a job or a dry run's plan is returned
- **THEN** it has no `id`, `downloads`, `total_limit`,
  `requested_total_limit`, `clamped_to_allowance` or link other than
  `download_urls.csv`, and no `stop_reason` when that is
  `plan_limit_reached`; every other field is as MapsData sent it

#### Scenario: Transient reads keep the run alive
- **WHEN** a status read is lost in transit or answers 408, 429 or a 5xx, or
  a completed job with emails carries no CSV link yet
- **THEN** the run stays RUNNING and settles on a later tick

#### Scenario: No emails, no charge
- **WHEN** the job completes with `email_count` 0
- **THEN** the run completes 200 without waiting for a link, and nothing
  bills

#### Scenario: Billed rows without a file are not charged
- **WHEN** the job completes with a non-zero `email_count` but
  `downloads.csv` false, or with `export_error` set
- **THEN** the run completes as a synthesized 500 over a provider 200 with
  code `export_unavailable`, zero usage, and the job is not in the output

#### Scenario: A failed scrape is zero-billed
- **WHEN** a poll reads the job `failed` or `cancelled`
- **THEN** the run completes as a synthesized 500 over a provider 200,
  zero usage, with the vendor's `error_message` as the public message

#### Scenario: A dry run bills nothing
- **WHEN** the body carries `dry_run: true`
- **THEN** the submit's 200 plan settles the run at once and nothing bills

### Requirement: A stop settles what was delivered
Stopping `mapsdataai#jobs` SHALL cancel the job, read it until it ends, and
settle it as a finished one.

#### Scenario: A stopped scrape that delivered emails
- **WHEN** the job reads `cancelled` with `email_count` 2 and its CSV link
- **THEN** the stop answers COMPLETED with the link, and usage is
  `{credits: {default: 2}, evidence: {RESULT: 2}}`

#### Scenario: A stopped scrape that delivered none
- **WHEN** the job reads `cancelled` with `email_count` 0
- **THEN** the stop answers COMPLETED and nothing bills

#### Scenario: Lost calls do not end the stop
- **WHEN** the cancel or a read is lost in transit or answers 503
- **THEN** the stop goes on, the cancel is sent again, and every round still
  reads the job, the last one included

#### Scenario: A job that does not end in time
- **WHEN** the job has not settled after 24 reads, 5 seconds apart
- **THEN** the stop answers UNRESOLVED

### Requirement: Free lookups
The connector SHALL provide `GET /categories` (`q` required),
`GET /categories/validate` (`name` required) and `GET /regions`, all FREE.
Each SHALL take an optional `country`, one of us, ca, uk, au, as
`mapsdataai#jobs` does.

#### Scenario: Resolving a category is free
- **WHEN** `GET /categories/validate?name=plumbers&country=ca` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}` and the output carries
  `canonical`

### Requirement: Shared-workspace isolation
The connector SHALL NOT expose any endpoint that reads, downloads, lists or
cancels a job by id, nor `client_id` on the submit body.
