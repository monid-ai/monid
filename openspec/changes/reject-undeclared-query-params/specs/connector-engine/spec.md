# connector-engine (delta)

## ADDED Requirements

### Requirement: Undeclared query parameters are refused
When an endpoint declares no `queryParams` schema, the engine SHALL reject
a caller input that carries one or more `queryParams` keys with
`INVALID_INPUT`, before any request is sent. An omitted or empty
`queryParams` SHALL pass. The check SHALL apply everywhere the engine
validates caller input (estimate, run, and every lifecycle phase), and
only to that input: query parameters a connector builds in
`input.toRequest` or in a lifecycle fn SHALL be sent as built.

#### Scenario: Caller query on an endpoint without a query schema
- **WHEN** a run passes `queryParams: {memory: "32768"}` to an endpoint that declares only a body
- **THEN** it fails `INVALID_INPUT` naming `input.queryParams`
- **AND** nothing reaches the transport

#### Scenario: No query, or an empty map
- **WHEN** the same endpoint runs with `queryParams` omitted or `{}`
- **THEN** the run proceeds as before

#### Scenario: Query built by the connector
- **WHEN** a lifecycle fn on an endpoint with no query schema calls `utils.http` with its own `queryParams`
- **THEN** those parameters are sent as built
