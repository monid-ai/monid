# br-lookup-connector (delta)

## ADDED Requirements

### Requirement: BR LOOKUP provider definition

The br-lookup provider SHALL declare name `br-lookup`, `request.baseUrl`
`https://brlookup.duckdns.org`, timeouts 30 s request / 45 s run, one
credit pool `default` ("US dollars"), an empty credential shape and a
pass-through `auth.inject`. It SHALL NOT declare a lifecycle, an
`input.toRequest`, a `usage.consolidate` or a static request header.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 60 `br-lookup#...` docs exist, each a GET whose
  `request.url` begins `https://brlookup.duckdns.org/v1/`
- **AND** all 60 share one `auth.inject` fn key

### Requirement: Flat per-call pricing

Every br-lookup endpoint SHALL be `PER_CALL`, consuming one `default`
credit line whose amount is the catalog price in US dollars (0.001,
0.002, 0.003, 0.005, 0.01, 0.015 or 0.03).

#### Scenario: The rate table

- **WHEN** a doc is estimated with a valid input
- **THEN** `usage.credits` is `{ default: <catalog price> }`

#### Scenario: An unpaid or failed call is zero-billed data

- **WHEN** the server answers 402, 409 or 503
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}` and the output is the server's body

### Requirement: Strict input mirrors

Every endpoint SHALL declare a strict `queryParams` input (an
empty strict object when the route takes no query), and every endpoint
whose path has placeholders SHALL also declare a strict `pathParams`
object; endpoints without path placeholders declare no `pathParams`.
An unknown or malformed field is INVALID_INPUT before the wire. Where
the server needs at least one of several selectors (RePET, UN list,
weather location), the input is a `z.union` of strict arms, each
requiring one selector.

#### Scenario: Near-valid input

- **WHEN** a path or query value breaks a documented bound (digit count,
  calendar date, year range, UF, XRPL address shape, company CUIT
  prefix, digits-only registry, a name with fewer than 3 visible
  characters, or no selector where one is required)
- **THEN** the run fails with INVALID_INPUT
- **AND** the same call with the bound respected is accepted
