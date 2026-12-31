# kookabox-connector (delta)

## ADDED Requirements

### Requirement: The box is an owned resource
`kookabox#create-box` SHALL provision `kookabox/box`, `kookabox#delete-box`
SHALL release it, and every other endpoint that takes a `box_id` SHALL be gated
on owning it.

#### Scenario: Create provisions
- **WHEN** `create-box` receives a 201 with an `id` and `created_at`
- **THEN** `resources.provisions` carries one seed whose `externalId` is the id

#### Scenario: A box without a readable id
- **WHEN** a 201 carries no `id`
- **THEN** the run fails, and never reports that nothing was made

#### Scenario: A foreign box never reaches KookaBox
- **WHEN** an endpoint runs with a `box_id` the workspace does not own
- **THEN** it answers 404 with empty usage and makes no upstream call

### Requirement: Calls are free and the box is metered
Every endpoint SHALL declare `UsageModelKind.FREE`. The resource SHALL declare
one meter, `box-time`, that consumes `cost_so_far` in Australian dollars.

#### Scenario: The meter is the box's own cost
- **WHEN** the box answers `cost_so_far: 0.0001485`
- **THEN** `box-time` consumes 0.0001485

#### Scenario: A failed read does not bill zero
- **WHEN** the read is non-2xx, or `cost_so_far` is null
- **THEN** the meter throws

#### Scenario: A later period is not billed twice
- **WHEN** the window starts a day or more after the box was created
- **THEN** the meter throws

### Requirement: Release settles before it deletes
`release` SHALL stop the box, wait until its last seconds are counted, read the
cost, delete the box and return the cost as `settledUsage`.

#### Scenario: A failed cost read
- **WHEN** the read before the delete is neither 2xx nor 404
- **THEN** `release` throws and nothing is deleted

#### Scenario: No cost to settle
- **WHEN** the read before the delete is 2xx, the box is younger than 365 days and
  `cost_so_far` is null
- **THEN** `release` throws and nothing is deleted

#### Scenario: The delete worked but its answer was lost
- **WHEN** the delete fails and the box then answers 404
- **THEN** `release` returns the cost it read before the delete

#### Scenario: A box older than a year
- **WHEN** the read's `Date` is 365 days or more after the box was created, to the
  second
- **THEN** the box is deleted and `release` returns no `settledUsage`

#### Scenario: Release is idempotent
- **WHEN** the box is already gone
- **THEN** it reports the box released, without `settledUsage`

### Requirement: The shared account stays private
No answer SHALL carry `created_by`, or a message about the balance, key or
limits of Monid's KookaBox account.

#### Scenario: An account refusal
- **WHEN** KookaBox answers `top_up_required`, `card_required` or `unauthorized`
- **THEN** the output is a retryable `provider_unavailable`

#### Scenario: No room
- **WHEN** KookaBox answers `account_limit` or `machine_full`
- **THEN** the output is a retryable `at_capacity`

### Requirement: Boxes sleep by default
`create-box` SHALL send `sleep_after_seconds: 900` when none is given.

#### Scenario: No sleep time given
- **WHEN** `create-box` runs without `sleep_after_seconds`
- **THEN** the wire body carries `sleep_after_seconds: 900`

### Requirement: File contents cannot run
`write-file` SHALL send the content as one quoted shell word and the path as an
environment variable.

#### Scenario: Shell syntax in the content
- **WHEN** the content is `it's $(id)`
- **THEN** the file holds exactly that text

#### Scenario: A failure inside a 200
- **WHEN** a command call answers 200 without an `exit_code`
- **THEN** the run is an error, never `found: false` or `written: false`

#### Scenario: Content that is not valid base64
- **WHEN** `encoding` is `base64` and the content cannot be decoded
- **THEN** `written` is false and the file is as it was before
