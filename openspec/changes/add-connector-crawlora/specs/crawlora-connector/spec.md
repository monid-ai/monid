# crawlora-connector (delta)

## ADDED Requirements

### Requirement: Crawlora provider definition
The crawlora provider SHALL declare name `crawlora`, `request.baseUrl`
`https://api.crawlora.net/api/v1`, auth `presets.auth.header("x-api-key")`, one
`default` credit pool labelled "Crawlora credits", and no `usage.consolidate`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly twelve `crawlora#` endpoints exist, each at its published
  credit price

### Requirement: Flat billing per successful call
Every endpoint SHALL be a flat `PER_CALL` billed on any 2xx, an empty search
result included, because the vendor charges it. Errors SHALL bill nothing.

#### Scenario: A search that matches nothing
- **WHEN** `crawlora#sofascore/search` answers 200 with `results: []`
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`

#### Scenario: A lookup that matches nothing
- **WHEN** `crawlora#tradingview/symbol` answers 404
- **THEN** usage is `{credits: {}, evidence: {}}`

### Requirement: Error projection
`output.fromError` SHALL return `bad_request` or `not_found` with the vendor's
reason for 400 and 404, and `provider_unavailable` with a neutral message for
any other status.

#### Scenario: The operator's key is refused
- **WHEN** the vendor answers 401
- **THEN** the output is `provider_unavailable` and does not mention the key
