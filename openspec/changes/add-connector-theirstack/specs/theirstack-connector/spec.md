# theirstack-connector (delta)

## ADDED Requirements

### Requirement: Eight endpoints, one key, one pool
The provider SHALL declare `https://api.theirstack.com`, the key as
`Authorization: Bearer`, and one pool of TheirStack API credits; every
endpoint SHALL take its id from its native path.

#### Scenario: The rate card
- **WHEN** each endpoint is estimated with its smallest input
- **THEN** a job costs 1 credit, a company 3, a company lookup 3, a count
  1, and the two catalogs nothing

### Requirement: Searches bill the rows on the page
`v1/jobs/search` SHALL count `data` at 1 credit each and
`v1/companies/search` at 3 each; the estimate SHALL be the page size,
25 by default.

#### Scenario: A page of two jobs
- **WHEN** the job search answers two jobs
- **THEN** `usage` is `{credits: {default: 2}, evidence: {RESULT: 2}}`

#### Scenario: A page of two companies
- **WHEN** the company search answers two companies
- **THEN** `usage` is `{credits: {default: 6}, evidence: {RESULT: 2}}`

### Requirement: Lookups and counts bill only when something comes back
`v1/companies/technologies` and `v1/companies/buying_intents` SHALL
count 1 when `data` has a row (3 credits) and 0 otherwise; the two counts
SHALL count 1 when `total_jobs` or `count` is above zero (1 credit) and 0
otherwise.

#### Scenario: An unknown company
- **WHEN** a lookup answers 200 with empty `data`
- **THEN** `usage` is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: Refusals are zero-billed data
A non-2xx SHALL settle with zero usage, and `fromError` SHALL lift
`error.title` and `error.description` into `message` and `error.code`
into `code`.

#### Scenario: A job search with no date filter
- **WHEN** the API answers 422 `E-024`
- **THEN** `isProviderError` is true, `usage` is
  `{credits: {}, evidence: {}}` and `message` starts with
  `Missing mandatory filter: `

### Requirement: No filter reads the shared account
The input gates SHALL refuse the reveal, company-list and CRM-status
filters, at the top level and inside the company search's `job_filters`.

#### Scenario: A reveal filter
- **WHEN** a job search sends `job_revealed: true`
- **THEN** the run is refused with `INVALID_INPUT` before any call
