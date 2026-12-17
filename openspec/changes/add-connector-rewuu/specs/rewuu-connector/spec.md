# rewuu-connector (delta)

## ADDED Requirements

### Requirement: Rewuu provider definition

The rewuu provider SHALL declare name `rewuu`, `request.baseUrl`
`https://rewuu.com/api/rest/v1`, auth `presets.auth.bearer()`, the FREE
usage model, and three provider notes (one business per key, the caller's
own plan, 429 as data). It SHALL NOT declare a lifecycle, an
`input.toRequest`, a `usage.consolidate`, a `usage.estimate`, a
`usage.evidence`, an `output.fromResponse`, an `output.fromError`, any
static request header, or a timeouts override.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 10 `rewuu#...` docs exist, each with a `request.url`
  beginning `https://rewuu.com/api/rest/v1/`, the same `auth.inject` fn
  key, and `usage.model.kind` `FREE`
- **AND** no doc carries `request.headers`, `usage.consolidate`,
  `output.fromResponse` or `output.fromError`

#### Scenario: The key travels in one header

- **GIVEN** a resolved `apiKey` credential
- **WHEN** any rewuu endpoint runs
- **THEN** the wire request carries it as `Authorization: Bearer <key>`
- **AND** no credential value appears in the compiled doc or a fixture

### Requirement: BYOK billing is FREE, not metered

Every doc SHALL settle at `{credits: {}, evidence: {}}`, on success and on
a provider error, because the caller's own Rewuu key draws on the
business's own Rewuu plan.

#### Scenario: A successful call bills nothing through Monid

- **WHEN** `GET /me` answers 200
- **THEN** `usage` is `{credits: {}, evidence: {}}`
- **AND** the output is the vendor's body unchanged

#### Scenario: A provider error bills nothing

- **WHEN** `GET /forms/{form_id}` answers 404
- **THEN** `isProviderError` is true, `usage` is
  `{credits: {}, evidence: {}}`, and the output is
  `{"error": {"code": "not_found", ...}}` unchanged

### Requirement: Ten exact, locked identities

The endpoint ids SHALL be exactly `rewuu#me`, `rewuu#forms`,
`rewuu#forms/{form_id}`, `rewuu#forms/options`, `rewuu#forms/create`,
`rewuu#events`, `rewuu#individual-links`, `rewuu#conversations`,
`rewuu#conversations/{conversation_id}` and `rewuu#withdrawals`, and each
SHALL be present in `connectors/ids.lock.json`.

#### Scenario: Identity drift fails the guard

- **WHEN** `deno task ids:check` runs
- **THEN** all ten ids are present and none is reported new, removed or
  renamed

### Requirement: Inputs are strict mirrors of the public documentation

Every input object, nested objects included, SHALL be `.strict()` and
SHALL mirror the published bodies at `https://rewuu.com/docs/api` as read
on 2026-12-12, with optionality only: no `.default()` and no transform.

#### Scenario: An unknown field is refused before the wire

- **WHEN** `rewuu#forms/create` runs with `responseLimit` instead of
  `response_limit`, or a name longer than 60 characters
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: The event body requires what the API requires

- **WHEN** `rewuu#events` runs without `details`, or with a type that does
  not start with a letter or digit
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: Path parameters are UUIDs

- **WHEN** `rewuu#forms/{form_id}` or
  `rewuu#conversations/{conversation_id}` runs with a non-UUID id
- **THEN** the run fails INVALID_INPUT before any wire call

### Requirement: The two POSTs send a run-stable Idempotency-Key

`rewuu#forms/create` and `rewuu#events` SHALL each send the run's own id
as `Idempotency-Key`, through ONE shared `lifecycle.start` fn, because
`POST /events` requires the header and `POST /forms` accepts it as a UUID.

#### Scenario: The header is a UUID and replays nothing twice

- **WHEN** `rewuu#events` or `rewuu#forms/create` runs
- **THEN** the wire request carries `Idempotency-Key` matching the run's
  UUID
- **AND** the header is not a static constant

### Requirement: Paging is one page per run

`GET /forms`, `GET /conversations` and `GET /withdrawals` SHALL take the
vendor's `limit` bounds and an opaque `cursor`, and SHALL return the page
unchanged, `next_cursor` included.

#### Scenario: The next page is a new run

- **WHEN** a list run answers with a non-null `next_cursor`
- **THEN** the caller passes that value as `cursor` in a new run
- **AND** `limit` outside the vendor's bound is refused before the wire

### Requirement: One category leaf

`connectors/categories.ts` SHALL add the leaf `customer-feedback`, and
every rewuu endpoint SHALL declare it.

#### Scenario: The category is closed and known

- **WHEN** the bundle compiles
- **THEN** `customer-feedback` is a registered leaf and no rewuu doc names
  an unknown category
