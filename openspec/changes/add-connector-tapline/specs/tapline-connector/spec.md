# tapline-connector (delta)

## ADDED Requirements

### Requirement: Tapline provider definition
The tapline provider SHALL declare name `tapline`, `request.baseUrl`
`https://api.tapline.sh`, auth `presets.auth.header("X-API-Key")`, the
request header `User-Agent: tapline-monid-connector`, a single `default`
credit pool labelled "Tapline credits", and a provider-level
`output.fromError` that reads `message` and `code`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** every `tapline#` id is in `connectors/tapline/test-inputs.json`
  and in `connectors/ids.lock.json`

### Requirement: Card from the vendor's OpenAPI
Each endpoint SHALL consume the `default` credits its
`x-tapline-credit-cost` states. List endpoints SHALL bill only when a
top-level result array is non-empty, as SHALL every endpoint whose card
says an empty result is free. Every non-2xx SHALL settle at zero.

#### Scenario: Empty page
- **WHEN** `tapline#pinterest/search` returns 200 with `pins: []`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Not found
- **WHEN** `tapline#tiktok/profile` returns 404 `not_found`
- **THEN** the run is a provider error with zero usage

### Requirement: Strict input mirrors
Each endpoint's inputs SHALL be `.strict()` mirrors of the vendor's
documented parameters, without its documented no-op parameters.

#### Scenario: Unknown key rejected
- **WHEN** a run passes `trim` to `tapline#pinterest/search`
- **THEN** input validation fails with `INVALID_INPUT`
