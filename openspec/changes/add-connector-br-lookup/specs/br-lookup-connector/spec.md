# br-lookup-connector (delta)

## ADDED Requirements

### Requirement: BR LOOKUP provider definition

The br-lookup provider SHALL declare name `br-lookup`, `request.baseUrl`
`https://207-246-77-68.sslip.io`, timeouts 30 s request / 45 s run, one
credit pool `default` ("US dollars"), an empty credential shape and a
pass-through `auth.inject`. It SHALL NOT declare a lifecycle, an
`input.toRequest`, a `usage.consolidate` or a static request header.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 55 `br-lookup#...` docs exist, each a GET whose
  `request.url` begins `https://207-246-77-68.sslip.io/v1/`
- **AND** all 55 share one `auth.inject` fn key

### Requirement: Flat per-call pricing

Every br-lookup endpoint SHALL be `PER_CALL`, consuming one `default`
credit line whose amount is the catalog price in US dollars (0.001,
0.002, 0.003, 0.005, 0.01 or 0.03).

#### Scenario: The rate table

- **WHEN** a doc is estimated with a valid input
- **THEN** `usage.credits` is `{ default: <catalog price> }`

#### Scenario: An unpaid or failed call is zero-billed data

- **WHEN** the server answers 402, 409 or 503
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}` and the output is the server's body

### Requirement: Strict input mirrors

Every endpoint SHALL declare strict `pathParams` and `queryParams`
objects, so an unknown or malformed field is INVALID_INPUT before the
wire.

#### Scenario: Near-valid input

- **WHEN** a path or query value breaks a documented bound (digit count,
  calendar date, year range, UF, XRPL address shape)
- **THEN** the run fails with INVALID_INPUT
- **AND** the same call with the bound respected is accepted
