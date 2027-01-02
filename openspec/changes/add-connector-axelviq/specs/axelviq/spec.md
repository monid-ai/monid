## ADDED Requirements

### Requirement: Inspect one domain

The connector SHALL require a bare domain and preserve the provider report.

#### Scenario: Partial success

- **WHEN** a report returns HTTP 200 with a failed TXT lookup
- **THEN** the output retains the lookup error and TLS details
- **AND** usage records one call

#### Scenario: Access or quota failure

- **WHEN** the gateway returns HTTP 403 or 429
- **THEN** the result indicates a provider error with zero Monid usage

#### Scenario: No target

- **WHEN** the domain is omitted
- **THEN** validation fails without calling the gateway
