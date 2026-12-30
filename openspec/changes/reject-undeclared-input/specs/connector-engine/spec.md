# connector-engine (delta)

## ADDED Requirements

### Requirement: Undeclared query parameters are refused
When an endpoint declares no `queryParams` schema, the engine SHALL reject
a caller input that carries one or more `queryParams` keys with
`INVALID_INPUT`, before any request is sent. An omitted or empty
`queryParams` SHALL pass. The check SHALL apply to caller input only, in
every phase that validates it; query parameters a connector builds in
`input.toRequest` or a lifecycle fn SHALL be sent as built.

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

### Requirement: An undeclared body is refused
When an endpoint declares no `body` schema, the engine SHALL reject a
caller body other than absent, `null` or an empty object with
`INVALID_INPUT`, before any request is sent, and SHALL NOT send an empty
one. The check SHALL apply to caller input only, in every phase that
validates it.

#### Scenario: Caller body on an endpoint without a body schema
- **WHEN** a run passes `body: {webhook_url: "https://example.test"}` to a POST that declares only query parameters
- **THEN** it fails `INVALID_INPUT` naming `input.body`
- **AND** nothing reaches the transport

#### Scenario: No body
- **WHEN** the same endpoint runs with the body absent, `null` or `{}`
- **THEN** the run proceeds with no body sent

#### Scenario: An empty body on a GET
- **WHEN** a GET that declares no body runs with `null` or `{}`
- **THEN** the request goes out without a body, rather than failing in fetch
