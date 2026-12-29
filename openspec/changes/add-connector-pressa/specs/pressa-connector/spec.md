# pressa-connector (delta)

## ADDED Requirements

### Requirement: Four endpoints under Pressa's own paths

The pressa provider SHALL declare name `pressa`, `request.baseUrl`
`https://api.pressa.dev/api/v1` and auth `presets.auth.header("X-API-Key")`,
and SHALL carry exactly `pressa#compile`, `pressa#public_templates`,
`pressa#public_templates/{slug}` and `pressa#public_templates/{slug}/render`.

#### Scenario: Identity is the wire path

- **WHEN** the compiled bundle is inspected
- **THEN** no pressa endpoint declares an explicit `endpoint`, and every
  compiled url begins `https://api.pressa.dev/api/v1/`

### Requirement: One finished PDF is one unit

`#compile` and `#public_templates/{slug}/render` SHALL declare `PER_CALL` at 1
unit of the pool `default`. The two gallery reads SHALL declare `FREE`.

#### Scenario: A finished PDF

- **WHEN** a compile or a render answers 200
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`, whatever
  the number of pages

#### Scenario: A failed compile

- **WHEN** Pressa answers 422 with a `diagnosis`
- **THEN** usage is `{credits: {}, evidence: {}}`, and the output carries the
  diagnosis, the line and the TeX log

#### Scenario: Data that does not fit the template

- **WHEN** a render is sent a string where the schema has a number
- **THEN** usage is empty, and `type_errors` names the field

### Requirement: The shared account does not reach the caller

`output.fromResponse` and `output.fromError` SHALL keep an allowlist of keys.
No output SHALL carry `plan`, `usage`, `upgrade_url`, `plan_required` or
`studio_url`.

#### Scenario: A finished PDF

- **WHEN** Pressa's answer carries `usage` and `studio_url`
- **THEN** neither is in the output

#### Scenario: A document over the page limit

- **WHEN** Pressa delivers the first 100 pages of 104 with a warning that names
  the plan
- **THEN** the output keeps `truncated` and `total_pages`, and its `warning`
  states the two page counts only

#### Scenario: A refused key

- **WHEN** Pressa answers 401
- **THEN** the error is `provider_unavailable`, with no mention of a key

#### Scenario: The month is used up

- **WHEN** Pressa answers 429 `rate_limit` without `retry_after`
- **THEN** the error is `capacity_exhausted`, with no plan, count or offer

#### Scenario: The per-minute throttle

- **WHEN** Pressa answers 429 `rate_limit` with `retry_after`
- **THEN** the error is `rate_limit`, `retryable` is true and `retry_after` is
  kept

### Requirement: Inputs reach only what the request carries

`#compile` SHALL accept `latex`, `compiler` and `assets`, as a strict object.

#### Scenario: The account's file library

- **WHEN** `#compile` runs with `use_stored_assets`
- **THEN** the run fails INVALID_INPUT before any wire call

### Requirement: A PDF call outlives Pressa's own limit

`#compile` and `#public_templates/{slug}/render` SHALL allow 90 s for the
request and the run, above the 60 s at which Pressa stops one engine run.

#### Scenario: A slow document

- **WHEN** a compile finishes after 58 seconds
- **THEN** the run returns the PDF instead of timing out
