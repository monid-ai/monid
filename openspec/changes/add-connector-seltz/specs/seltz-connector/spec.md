# seltz-connector (delta)

## ADDED Requirements

### Requirement: Seltz provider surface
The seltz provider SHALL inject its key as the `x-api-key` header on
`https://api.seltz.ai` and SHALL expose exactly `seltz#v1/search` and
`seltz#v1/fetch`. Bodies SHALL be strict and SHALL NOT accept `api_key`.

#### Scenario: Misspelled filter
- **WHEN** a caller passes `include_domain` to `seltz#v1/search`
- **THEN** the run fails with INVALID_INPUT before any network call

### Requirement: Search bills per search by tier
`seltz#v1/search` SHALL default `tier` to `pro` and SHALL consume 0.003 US
dollars per `pro` search and 0.001 per `base` search, whatever the number of
documents returned. The tier SHALL be read as the vendor reads it: case and
surrounding whitespace are ignored, and null means the default.

#### Scenario: Default tier
- **WHEN** a search without `tier` returns 200
- **THEN** usage is `{credits: {default: 0.003}, evidence: {pro_search: 1}}`

#### Scenario: Base tier
- **WHEN** a search with `tier: "base"` returns 200
- **THEN** usage is `{credits: {default: 0.001}, evidence: {base_search: 1}}`

### Requirement: Fetch bills per page read
`seltz#v1/fetch` SHALL consume 0.001 US dollars for each result whose
`status` is `ok` and nothing for a result whose `status` is `error`.

#### Scenario: One of two URLs fails
- **WHEN** two URLs are requested and one result has status `error`
- **THEN** usage is `{credits: {default: 0.001}, evidence: {RESULT: 1}}`
