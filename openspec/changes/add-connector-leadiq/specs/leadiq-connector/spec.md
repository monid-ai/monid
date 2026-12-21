# leadiq-connector (delta)

## ADDED Requirements

### Requirement: LeadIQ provider definition
The leadiq provider SHALL declare name `leadiq`, `request.baseUrl`
`https://data.leadiq.com`, auth `presets.auth.header("X-API-Key")`, an
`Accept: application/json` header, timeouts of 60 s per request and 120 s
per run, category `people-enrichment`, the pools `work_email`, `phone` and
`email_verification`, and a provider-level `output.fromError`. No summary,
description or note states a price.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly four `leadiq#` endpoints exist: `v1/credits`,
  `v1/emails/find`, `v1/emails/verify`, `v1/phones/find`, sharing one auth
  fn and one error fn

### Requirement: Find endpoints bill on found
`leadiq#v1/emails/find` and `leadiq#v1/phones/find` SHALL settle one data
point of their own pool (`work_email`, `phone`) when the response carries
`found: true`, and nothing otherwise. The estimate SHALL be one data
point. The two endpoints SHALL share one evidence fn.

#### Scenario: Found
- **WHEN** `leadiq#v1/emails/find` returns 200 with `found: true`
- **THEN** usage is `{credits: {work_email: 1}, evidence: {RESULT: 1}}`
  and the output is the vendor's body

#### Scenario: Miss is free
- **WHEN** either find endpoint returns 200 with `found: false`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}` and the run is
  not a provider error

### Requirement: Verification bills the vendor's own receipt
`leadiq#v1/emails/verify` SHALL settle one `email_verification` per slot
the response marks `charged: true`. The estimate SHALL be one per address
sent.

#### Scenario: A repeated address is charged once
- **WHEN** one address is sent twice and both slots return a verdict, the
  first `charged: true`, the second `charged: false`
- **THEN** usage is `{credits: {email_verification: 1}, evidence:
  {RESULT: 1}}`

#### Scenario: No verdict, no charge
- **WHEN** a slot carries no `status` and `charged: false`
- **THEN** it adds nothing to usage

### Requirement: Credits is free
`leadiq#v1/credits` SHALL declare the `FREE` model and take no input.

#### Scenario: Balance read
- **WHEN** `leadiq#v1/credits` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}` and the output is the
  vendor's body

### Requirement: Errors are free data
Every non-2xx SHALL complete as provider-error data with
`{credits: {}, evidence: {}}`. `output.fromError` SHALL lift the vendor's
`message` and string `code`.

#### Scenario: Out of credits
- **WHEN** the vendor answers 402
- **THEN** the run is a provider error with empty usage

### Requirement: Strict inputs
The person clue and the verify body SHALL be strict and mirror the
vendor's fields. `emails` SHALL hold 1 to 10 well-formed addresses.

#### Scenario: Unknown key rejected
- **WHEN** a caller passes `phone` in a person clue, or any body or query
  parameter to `leadiq#v1/credits`
- **THEN** the run fails with INVALID_INPUT before any network call

#### Scenario: Batch bounds
- **WHEN** a caller sends 1 or 10 addresses to `leadiq#v1/emails/verify`
- **THEN** the input passes; 0 or 11 fail with INVALID_INPUT
