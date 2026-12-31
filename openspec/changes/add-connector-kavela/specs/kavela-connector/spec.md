# kavela-connector (delta)

## ADDED Requirements

### Requirement: Publishing provisions one owned page
`kavela#publish`, `kavela#publish-form` and `kavela#publish-app` SHALL charge
0.20, 1.20 and 4.49 for publishing and the first month, and SHALL provision
exactly one `kavela/page` whose external id is Kavela's `site_id`.

#### Scenario: The answer is lost
- **WHEN** a publish is lost in transit and later answered under the same key
- **THEN** the run completes with one page, one charge and one owner

#### Scenario: The run is stopped before an answer
- **WHEN** the run times out or is stopped
- **THEN** Kavela is told to give the publish up by its key, and the outcome
  is UNRESOLVED unless Kavela confirms it

#### Scenario: A refused page
- **WHEN** Kavela refuses the page
- **THEN** its answer is relayed, nothing is charged and nothing is owned

### Requirement: Monthly rent
`kavela/page` SHALL declare one fixed line of 0.20 a month anchored on its
creation. A page with a form and a full app SHALL report 1.20 as observed
usage.

#### Scenario: Kavela is down
- **WHEN** `verify` gets a failed or malformed answer that does not name the
  page as gone
- **THEN** it throws, and the page is not released

### Requirement: Only the owner's pages
`update`, `get`, `answers`, `manage`, `credits`, `traffic`, `domain` and
`release` SHALL be keyed on `$.body.siteId`
against the workspace's owned pages, and `list` SHALL read only those.

#### Scenario: Another workspace's page
- **WHEN** a caller names a page it does not own
- **THEN** the answer is a 404 and Kavela is never called

### Requirement: What a page buys is paid once
`credits` (1.00 a dollar), `traffic` (1.50 a pack) and `domain` (5.00 for the
first month) SHALL send the run id as `Idempotency-Key` on every try, stay
RUNNING until Kavela itself answers for that key, and charge what
`charged_usd` says.

#### Scenario: The answer is lost
- **WHEN** a paid call reaches Kavela and its answer does not come back
- **THEN** the next try gets the first answer, and it is charged once

#### Scenario: Stopped unanswered
- **WHEN** the run is stopped before an answer
- **THEN** Kavela gives the call up by its key and nothing is charged

### Requirement: A domain is a rented resource
`kavela#domain` SHALL provision `kavela/domain`, one fixed line of 5.00 a
month, only from an answer that carries a domain id.

#### Scenario: Records still to add
- **WHEN** Kavela answers `409 add_records`
- **THEN** the records are relayed, nothing is charged and nothing is owned

### Requirement: One free manage call
`kavela#manage` SHALL relay an action and its input for an owned page, free.

#### Scenario: An unknown action
- **WHEN** Kavela answers `400 unknown_action`
- **THEN** its list of actions is relayed and nothing is charged
