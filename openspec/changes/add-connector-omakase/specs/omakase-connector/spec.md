# omakase-connector (delta)

## ADDED Requirements

### Requirement: Omakase provider definition
The Omakase provider SHALL declare name `omakase`, `request.baseUrl`
`https://customers.omakasebiz.jp/api/data/v1`, auth `presets.auth.bearer()`, one
credit pool `default` ("Omakase credits"), a `usage.consolidate` that claims
`credits_used` and removes it from the output, and an `output.fromError` that
digests `{error: {code, message}}` into `{message, error_code?, raw}`.

#### Scenario: The reported meter settles
- **WHEN** `omakase#companies/enrich` answers with `credits_used: 0.1`
- **THEN** credits are `{default: 0.1}` and the derived `{default: 0.2}` is
  reported as `usage.mismatch`

#### Scenario: The vendor charged nothing
- **WHEN** a metered endpoint returns items with `credits_used: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: The meter is absent
- **WHEN** a 200 carries no `credits_used`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`: items are never
  counted as a charge

#### Scenario: A provider error is free
- **WHEN** any endpoint answers non-2xx
- **THEN** `isProviderError` is true and usage is
  `{credits: {}, evidence: {}}`

### Requirement: Company search is free
`omakase#companies/search` SHALL be `FREE` and SHALL require at least one of
`q` (not blank, up to 120 characters), `prefecture` (JIS code `01` to `47`) or
`industry` (`A` to `T`), with an optional `limit` of 1 to 25 and an optional
64-character `cursor`. Its metadata SHALL say that `q` matches the whole company
name only, and that `cursor` goes with the same filters as the first request.

#### Scenario: No filter
- **WHEN** it runs with only `limit` or only `cursor`
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

### Requirement: Company profiles bill per match
`omakase#companies/enrich` SHALL take exactly one of `id` (16 digits),
`corporate_number` (13 digits) or `domain` (lowercase, up to 253 characters),
and SHALL state 0.2 credit per matched company. Its metadata SHALL say that
`description` is always null for now and that the names in `sources` are shown
with the data.

#### Scenario: A match with null fields
- **WHEN** a company is returned with null fields and `credits_used: 0.2`
- **THEN** credits are `{default: 0.2}`

#### Scenario: A miss
- **WHEN** the vendor answers 404
- **THEN** usage is `{credits: {}, evidence: {}}`

#### Scenario: Two identifiers
- **WHEN** it runs with two identifiers
- **THEN** the run fails with `INVALID_INPUT` and no request is sent

### Requirement: Mailboxes bill per address returned
`omakase#companies/emails` SHALL require `id` (16 digits) and `limit` (1 to 25),
SHALL estimate `limit` credits, and SHALL state 1 credit per address returned.

#### Scenario: Fewer addresses than the limit
- **WHEN** two addresses and `credits_used: 2` come back for `limit: 5`
- **THEN** credits are `{default: 2}`

#### Scenario: The charge is lower than the count
- **WHEN** two addresses come back with `credits_used: 1`
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`

#### Scenario: An empty list
- **WHEN** `emails` is empty
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: A paid read is sent once
Every Omakase request SHALL carry `Connection: close`, so that no paid read
uses a connection an earlier request left open. `omakase#companies/enrich` and
`omakase#companies/emails` SHALL send one request, and SHALL settle a transport failure, or a
2xx whose body is not a JSON object, as a zero-usage 502 result with
`error_code` `incomplete_answer` instead of throwing a `retriable` error.
`omakase#companies/search` SHALL keep the engine's default error.

#### Scenario: The connection drops while the response arrives
- **WHEN** the body of a paid read is cut off
- **THEN** one request was sent, and the run settles 502 with usage
  `{credits: {}, evidence: {}}`

#### Scenario: Omakase answers 429 or 500
- **WHEN** a paid read answers 429 or 500
- **THEN** the run settles with that status and Omakase's own error

#### Scenario: The key is missing
- **WHEN** no credential is configured
- **THEN** the run throws `MISSING_CREDENTIAL` and no request is sent

### Requirement: A live pass means a charged read
The live test of `omakase#companies/emails` SHALL read the company named by
`OMAKASE_LIVE_MAILBOX_COMPANY_ID`, SHALL be ignored without it, and SHALL fail
when no address comes back. No live test SHALL print a company or an address.

#### Scenario: The company has no mailbox
- **WHEN** the live read returns an empty list
- **THEN** the test fails with `UNCONFIRMED`

### Requirement: Fixtures hold no real data
Every Omakase fixture SHALL carry the `synthetic-`
prefix and SHALL name only fictional companies and `example.com` /
`example.co.jp` addresses.

#### Scenario: Reading a fixture
- **WHEN** any file in `connectors/omakase/**/fixtures/` is opened
- **THEN** its name starts with `synthetic-` and its description says
  SYNTHETIC
