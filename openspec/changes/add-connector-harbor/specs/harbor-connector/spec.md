# Harbor connector

## Requirements

### Requirement: Public discovery is free and unauthenticated

The harbor provider SHALL declare empty `auth.credentials` and a passthrough
`auth.inject` so runs validate with no API key and no `MISSING_CREDENTIAL`.

#### Scenario: Listing search without credentials

- **WHEN** `harbor#public/listings` runs with valid query params and no env key
- **THEN** the transport completes with HTTP 2xx or provider-error data and
  zero usage credits

### Requirement: Wire shape matches the public OpenAPI

Listings, listing detail, categories, and sellers endpoints SHALL target
`https://harbormarket.ai/api/v1/public/...` only.