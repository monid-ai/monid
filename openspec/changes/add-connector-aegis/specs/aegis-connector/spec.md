# aegis-connector (delta)

## ADDED Requirements

### Requirement: AEGIS provider definition
The aegis provider SHALL declare name `aegis`, `request.baseUrl`
`https://aegis.int-tech.solutions/api/public/v1`, auth
`presets.auth.bearer()` with the default `{apiKey}` credential, timeouts
45 s / 45 s, one credit pool `default` ("AEGIS requests"), and NO
`usage.consolidate` (responses carry no usage receipt).

#### Scenario: An event search consumes one request
- **WHEN** `POST /events/search` returns 200 with any number of events
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`
- **AND** the body passes through unchanged (`events`, `next_cursor`,
  `applied_filters`, `notes`)

#### Scenario: Lookups are free
- **WHEN** `GET /taxonomy` or `GET /coverage` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}`

#### Scenario: An invalid key is a hidden 404
- **WHEN** any endpoint is called with a missing or invalid API key
- **THEN** the run completes as HTTP 404, `isProviderError` true, usage
  `{credits: {}, evidence: {}}`, and the envelope
  `{error: {type: "not_found", message: "Not Found"}}` rides through

### Requirement: Five endpoints
The connector SHALL provide `aegis#events/search` (`POST
/events/search`), `aegis#events/get` (`GET /events/{event_id}`, authored
identity), `aegis#events/stats` (`POST /events/stats`), `aegis#taxonomy`
(`GET /taxonomy`) and `aegis#coverage` (`GET /coverage`), all in the
`risk-events` category. Bodies SHALL be strict mirrors of the API's
request models, and every doc SHALL declare `queryParams: zNoQuery`.

#### Scenario: Unknown body fields are rejected
- **WHEN** `POST /events/search` is called with a field the API does not
  define, a country code that is not ISO alpha-2, or `limit` above 100
- **THEN** the run fails INVALID_INPUT
- **AND** the same body without the fault is accepted

#### Scenario: Stats needs a known bucket
- **WHEN** `POST /events/stats` is called with `group_by: "year"`
- **THEN** the run fails INVALID_INPUT, while `group_by: "country"` is
  accepted

#### Scenario: A stray query parameter is rejected
- **WHEN** any endpoint is called with a query parameter
- **THEN** the run fails INVALID_INPUT

#### Scenario: An unknown event is not billed
- **WHEN** `GET /events/{event_id}` is called with an id that does not
  exist
- **THEN** the run completes as HTTP 404 `not_found`, `isProviderError`
  true, usage `{credits: {}, evidence: {}}`
