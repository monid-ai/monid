# chartquery-connector (delta)

## ADDED Requirements

### Requirement: ChartQuery provider definition
The chartquery provider SHALL declare name `chartquery`, `request.baseUrl` `https://api.chartquery.com`, auth `presets.auth.header("x-api-key")`, timeouts 60 s / 60 s, one credit pool `default`, a PER_CALL model, and NO `usage.consolidate` (responses carry no usage receipt). Each endpoint SHALL send `share=true` and SHALL state its own credit amount.

#### Scenario: ChartQuery Chart costs 5 credits
- **WHEN** `GET /v1/chart` returns 200
- **THEN** the request carried `share=true` and usage is `{credits: {default: 5}, evidence: {CALL: 1}}`
- **AND** the vendor payload rides through unchanged
#### Scenario: ChartQuery QR Code costs 3 credits
- **WHEN** `GET /v1/qrcode` returns 200
- **THEN** the request carried `share=true` and usage is `{credits: {default: 3}, evidence: {CALL: 1}}`
- **AND** the vendor payload rides through unchanged
#### Scenario: ChartQuery Barcode costs 3 credits
- **WHEN** `GET /v1/barcode` returns 200
- **THEN** the request carried `share=true` and usage is `{credits: {default: 3}, evidence: {CALL: 1}}`
- **AND** the vendor payload rides through unchanged
#### Scenario: ChartQuery Diagram costs 5 credits
- **WHEN** `GET /v1/diagram` returns 200
- **THEN** the request carried `share=true` and usage is `{credits: {default: 5}, evidence: {CALL: 1}}`
- **AND** the vendor payload rides through unchanged

#### Scenario: A 401 is data, zero usage
- **WHEN** any endpoint is called with an invalid API key, which is sent upstream (a missing or empty key fails as `MISSING_CREDENTIAL` before any request is built)
- **THEN** the run completes as HTTP 401, `isProviderError` true, usage `{credits: {}, evidence: {}}`, and the vendor error envelope rides through

### Requirement: 4 endpoints with strict inputs
The connector SHALL provide `chartquery#v1/chart`, `chartquery#v1/qrcode`, `chartquery#v1/barcode`, `chartquery#v1/diagram`. Each input SHALL be a strict object: the required fields SHALL be enforced and an unknown key, `share` included, SHALL be rejected as `INVALID_INPUT`.

#### Scenario: Missing or unknown inputs are rejected
- **WHEN** an endpoint is called without its required field, or with an unknown key
- **THEN** the run is rejected as `INVALID_INPUT` before any request is sent
