# GEO Probe connector

## ADDED Requirements

### Requirement: Regional search

The `geo-probe#regional-search` operation SHALL send a nonblank `prompt` and a `region` of `KR`, `JP`, or `US` to `POST /v1/marketplace/chat`. Authentication SHALL inject the configured provider credential in `x-api-key`. The response SHALL preserve the region, answer and sources from the upstream API.

#### Scenario: Query Japan

- **WHEN** a caller starts a search for `JP` with a nonblank prompt
- **THEN** the connector immediately acknowledges the run
- **AND** the first poll sends the POST with an `Idempotency-Key` specific to the run
- **AND** a terminal upstream response completes the run

#### Scenario: Retry an in-progress search

- **WHEN** a poll returns HTTP 409 with `search_in_progress`
- **THEN** the connector polls again with the same `Idempotency-Key`
- **AND** the run is metered only when an upstream success completes it

### Requirement: Count completed requests

The connector SHALL count one request on an upstream success. An upstream error SHALL keep its status and incur zero metered usage.

#### Scenario: Unauthorized upstream request

- **WHEN** the upstream POST returns HTTP 401
- **THEN** the result preserves HTTP 401 and settles with zero usage
