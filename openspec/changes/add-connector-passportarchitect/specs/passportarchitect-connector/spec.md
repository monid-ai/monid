# passportarchitect-connector (delta)

## ADDED Requirements

### Requirement: Provider definition
The provider SHALL declare name `passportarchitect`, `request.baseUrl`
`https://api.passportarchitect.com`, auth `presets.auth.header("X-API-Key")`,
one credit pool `default` counted in lookups, and no `consolidate`. Output
SHALL be the vendor's body unchanged.

#### Scenario: Dates, qualifications and nulls survive
- **WHEN** a value is null, qualified or not yet verified
- **THEN** `value`, `display`, `as_of`, `qualifier` and `meta` reach the caller
  as the vendor sent them

### Requirement: Draws
A lookup by field SHALL draw 1 and a comparison 1 per country returned. The
subject endpoints SHALL draw 1 (business tax, employment, property,
citizenship, pets, essentials) or 2 (income tax, investor tax, residency, US
citizens), a comparison by subject the same per country returned, a single
question 1, and the full profile 12. Search by criteria, ranking, lists,
programme search and dataset revisions SHALL draw 1 per row returned. A programme record
SHALL draw 2, alone or in a comparison. The programme list, coverage and field
definitions SHALL be FREE.

#### Scenario: An empty answer
- **WHEN** no country, programme or revision matches
- **THEN** the usage credits are empty

#### Scenario: A refusal by the vendor
- **WHEN** the vendor answers 400, 401, 403, 404, 429 or 503
- **THEN** `isProviderError` is true and usage is
  `{credits: {}, evidence: {}}`

### Requirement: Marketplace scope
Input SHALL be limited to the 54 published data fields, one to five per call,
two to ten countries per comparison, one to five conditions and ten rows per
search, twenty rows per ranking, 66 rows per list, two or three programmes per comparison, one
country per programme list or revision log, and at most ten revisions. Unknown
parameters SHALL be refused.

#### Scenario: A request for everything
- **WHEN** `fields` is missing, empty, a wildcard, over five, or names a field
  outside the list
- **THEN** the run fails with `INVALID_INPUT` and no upstream call is made

#### Scenario: Limits a schema cannot carry
- **WHEN** a country is repeated or a window is longer than 90 days
- **THEN** the vendor answers 400 and nothing is charged
