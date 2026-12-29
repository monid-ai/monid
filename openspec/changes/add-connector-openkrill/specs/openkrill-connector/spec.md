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
An endpoint whose answer says no source was read SHALL settle zero.

#### Scenario: The source did not answer
- **WHEN** a 200 answer carries `status: unavailable`
- **THEN** usage counts nothing

### Requirement: The operator's account stays private
A 401 or 402 SHALL answer `provider_unavailable` without the vendor's words.

#### Scenario: Balance spent
- **WHEN** the API answers 402 `insufficient_credit`
- **THEN** the caller gets `provider_unavailable`

### Requirement: Not offered to users in Vietnam
`openkrill#jobs/remote` SHALL refuse a `country` that names Vietnam without
calling the API.

#### Scenario: Vietnam as the country
- **WHEN** `country` is `VN`, `VNM`, `Vietnam` or `Viet Nam`, in any case
- **THEN** the run answers 400 `region_not_served` and settles nothing
