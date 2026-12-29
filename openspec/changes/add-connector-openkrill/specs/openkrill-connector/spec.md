# openkrill-connector (delta)

## ADDED Requirements

### Requirement: OpenKrill provider definition
The openkrill provider SHALL declare `request.baseUrl`
`https://api.openkrill.app/v1/plugins`, `x-api-key` auth, one credit pool in US
dollars and a flat price on every endpoint.

#### Scenario: A successful call costs the flat price
- **WHEN** an endpoint answers 200
- **THEN** usage is the endpoint's pinned price

#### Scenario: A refused call costs nothing
- **WHEN** an endpoint answers non-2xx
- **THEN** usage is empty and the output carries `message` and `code`

### Requirement: Quoted post text is not passed on
`openkrill#jobs/remote` SHALL remove the text quoted around a keyword match.

#### Scenario: A post quote holds a contact address
- **WHEN** a match quotes text with an email address
- **THEN** the output keeps the keyword and field and drops the text

### Requirement: An unread source costs nothing
`jobs/company`, `security/cves`, `security/dependency-triage`,
`security/recently-exploited`, `domain/registration`, `us/vehicle-recalls`
and `us/vehicle-report` SHALL settle zero when the answer says no source was
read. The other endpoints charge the flat price for every 200, including an
answer that says a page could not be read.

#### Scenario: The source did not answer
- **WHEN** one of those endpoints answers 200 and its status says the source
  was not read
- **THEN** usage counts nothing

#### Scenario: A page that could not be read
- **WHEN** a page check answers 200 with `reachable: false`
- **THEN** usage is the endpoint's pinned price

### Requirement: The operator's account stays private
A 401 or 402 SHALL answer `provider_unavailable` without the vendor's words.

#### Scenario: Balance spent
- **WHEN** the API answers 402 `insufficient_credit`
- **THEN** the caller gets `provider_unavailable`

### Requirement: Not offered to users in Vietnam
`openkrill#jobs/remote` SHALL refuse a `country` that names Vietnam without
calling the API.

#### Scenario: Vietnam as the country
- **WHEN** `country` is `VN`, `VNM` or a name holding `Vietnam` or `Viet Nam`
  (such as `Socialist Republic of Vietnam`), in any case, accent or spacing
- **THEN** the run answers 400 `region_not_served` and settles nothing
