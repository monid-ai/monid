# pricebell-connector (delta)

## ADDED Requirements

### Requirement: PriceBell provider definition
The pricebell provider SHALL declare name `pricebell`, `request.baseUrl` `https://www.pricebell.dev/api/v1`, auth `presets.auth.bearer()`, timeouts 60 s / 60 s, no credit pool and a provider-level FREE model, and NO `usage.consolidate` (responses carry no usage receipt).

#### Scenario: PriceBell Google Shopping Search is free
- **WHEN** `GET /search` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}`
- **AND** the vendor payload rides through unchanged
#### Scenario: PriceBell Price History is free
- **WHEN** `GET /history` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}`
- **AND** the vendor payload rides through unchanged

#### Scenario: A 401 is data, zero usage
- **WHEN** any endpoint is called with an invalid API key, which is sent upstream (a missing or empty key fails as `MISSING_CREDENTIAL` before any request is built)
- **THEN** the run completes as HTTP 401, `isProviderError` true, usage `{credits: {}, evidence: {}}`, and the vendor error envelope rides through

### Requirement: 2 endpoints with strict inputs
The connector SHALL provide `pricebell#search`, `pricebell#history`. Each input SHALL be a strict object: the required fields SHALL be enforced and an unknown key SHALL be rejected as `INVALID_INPUT`.

#### Scenario: Missing or unknown inputs are rejected
- **WHEN** an endpoint is called without its required field, or with an unknown key
- **THEN** the run is rejected as `INVALID_INPUT` before any request is sent
