# xdataapi-connector (delta)

## ADDED Requirements

### Requirement: xdataapi provider definition
The xdataapi provider SHALL declare `request.baseUrl`
`https://api.xdataapi.io/v1`, auth `presets.auth.header("x-api-key")` and
one credit pool `default` labelled "xdataapi.io credits".

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly nineteen `xdataapi#` endpoints exist

### Requirement: Usage follows the vendor's receipt
Each endpoint SHALL count `items` as RESULT at its published rate, except
`users/typeahead`, which SHALL count 1 for a call with a match. A page with
items SHALL settle at the vendor's `credits_charged`.

#### Scenario: A page of tweets
- **WHEN** a search returns two tweets with `credits_charged: 2`
- **THEN** usage is `{credits: {default: 2}, evidence: {RESULT: 2}}`

#### Scenario: A cached page
- **WHEN** the same page comes from the vendor's cache with
  `credits_charged: 1`
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 2}}`

### Requirement: Empty results and errors are free
A 200 with `items: 0` SHALL settle at zero credits, also when the vendor
charged for it. A vendor error SHALL settle at zero usage.

#### Scenario: An empty search that the vendor charged for
- **WHEN** a search returns `items: 0` with `credits_charged: 1`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: Operator account facts stay out of the output
The output SHALL NOT carry `credits_charged` or `balance_remaining`. An
error with the code `missing_key`, `invalid_key`, `no_credits` or
`email_not_allowed` SHALL become `provider_unavailable`.

#### Scenario: The vendor refuses the key
- **WHEN** the vendor answers 401 `invalid_key`
- **THEN** the output has `error_code: "provider_unavailable"` and no
  vendor body

### Requirement: One list per profile batch
`users/batch` SHALL accept exactly one of `handles` and `ids`.

#### Scenario: Both lists
- **WHEN** the body has `handles` and `ids`
- **THEN** the run fails INVALID_INPUT before any request
