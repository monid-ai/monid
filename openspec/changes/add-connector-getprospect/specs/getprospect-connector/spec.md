# getprospect-connector (delta)

## ADDED Requirements

### Requirement: GetProspect provider definition
The getprospect provider SHALL declare name `getprospect`,
`request.baseUrl` `https://api.getprospect.com/v2`, the key in the
`x-api-key` header, the pools `email_find`, `email_verify`, `person`,
`company`, `phone` and `search`, and no `usage.consolidate`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly nine `getprospect#` endpoints exist

### Requirement: Only answered lookups are charged
Each lookup endpoint SHALL count one RESULT when GetProspect answers it and
none otherwise; each search endpoint SHALL count one RESULT per row returned.
`people/count` and `search/suggest` SHALL be FREE.

#### Scenario: An address is found
- **WHEN** `getprospect#email/find` returns an address
- **THEN** usage is `{credits: {email_find: 1}, evidence: {RESULT: 1}}`

#### Scenario: A miss as a 200
- **WHEN** GetProspect answers 200 with `success: false`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A miss as a 404
- **WHEN** GetProspect answers 404
- **THEN** the caller gets the 404 and usage is `{credits: {}, evidence: {}}`

#### Scenario: A person whose email search still runs
- **WHEN** `getprospect#people/enrich` returns `data.email.status`
  `searching`
- **THEN** no RESULT is counted, and the caller gets the person's id and
  email status without the profile

### Requirement: Priced options are refused
Bodies SHALL be strict, and `enrich_email` and `enrich_phone` on the searches
and `enrich_phone` on `people/enrich` SHALL be refused as INVALID_INPUT.

#### Scenario: A search that asks for phones
- **WHEN** `getprospect#people/search` is called with `enrich_phone: true`
- **THEN** it is refused before any call

### Requirement: Monid's account stays private
A 401, 402, 403 or a 429 for the monthly limit of the plan SHALL be answered as a 503 `PROVIDER_UNAVAILABLE` with the
vendor status as `providerHttpStatus`, and `metadata.credits`, `saved` and
`revealed` SHALL be removed from every answer.

#### Scenario: The balance is used up
- **WHEN** GetProspect answers 402
- **THEN** the caller gets the neutral 503, uncharged

#### Scenario: A malformed address
- **WHEN** `getprospect#email/verify` is asked about `not-an-email`
- **THEN** the caller gets `invalid` and no RESULT is counted

### Requirement: One caller never sees what another paid for
`getprospect#people/search` SHALL answer no email address and no `mobile_phone`,
`getprospect#people/enrich` no `mobile_phone`,
and `getprospect#phone/find` no email address and, on a miss, no person.

#### Scenario: A row whose email was bought before
- **WHEN** GetProspect answers a search row with `email.address`
- **THEN** the caller gets the row without the address

#### Scenario: A phone miss
- **WHEN** GetProspect finds no number and answers the person's profile, as a
  200 or a 404
- **THEN** the caller gets the miss without the profile
