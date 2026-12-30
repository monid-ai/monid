# outbound-dev-connector (delta)

## ADDED Requirements

### Requirement: One person by LinkedIn profile URL
`outbound-dev#people/profile` SHALL send `POST /people/search` with the
caller's `linkedinUrl` and `limit: 1`. It SHALL require `linkedinUrl` and
accept no other field. It SHALL price a leaf `PER_UNIT` in `RESULT` units at
0.002 dollars, with evidence counting the rows in `data`, and estimate one.

#### Scenario: A profile is found
- **WHEN** the answer's `data` holds one person
- **THEN** usage is `{credits: {default: 0.002}, evidence: {RESULT: 1}}`

#### Scenario: A profile is not found
- **WHEN** the answer is `200` with an empty `data`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}` and
  `isProviderError` is false

#### Scenario: A search is sent to the lookup
- **WHEN** the body carries `query`, `filters`, `limit` or `cursor`
- **THEN** the input gate refuses it and no request is sent

### Requirement: Companies by website domain
`outbound-dev#companies/enrich` SHALL send `POST /companies/search` with the
caller's `domains` as the `domains` filter and `limit` equal to their
number. It SHALL require 1 to 100 `domains` and accept no other field. It
SHALL price a leaf `PER_UNIT` in `RESULT` units at 0.002 dollars, with
evidence counting the rows in `data`, and estimate one row a domain.

#### Scenario: One of two domains is found
- **WHEN** two domains are sent and `data` holds one company
- **THEN** usage is `{credits: {default: 0.002}, evidence: {RESULT: 1}}` and
  the output's `unmatchedDomains` names the other domain

#### Scenario: More companies match than domains were sent
- **WHEN** the answer carries `pagination.nextCursor` and no
  `unmatchedDomains`
- **THEN** both pass through as they came, and usage counts only the rows in
  `data`

### Requirement: Email and phone in one call
`outbound-dev#people/enrich/contact` SHALL send `POST /people/enrich` with
`find: "email_and_phone"`, from the single-shot start the two single lookups
share. It SHALL NOT accept `find` or `personId` from the caller, and SHALL
drop `personId` from the output. It SHALL price the four lines the single
lookups price, with evidence reading `found.email.foundBy` and
`found.phone.foundBy`, and claim the stated charge.

#### Scenario: Both are found
- **WHEN** the package finds the email, the waterfall finds the number and
  outbound.dev states a charge of `0.120000`
- **THEN** usage credits are `{default: 0.12}` and `email_found_package` and
  `phone_found_waterfall` each count one

#### Scenario: Only the number is found
- **WHEN** `found` holds a phone number from the package and no email
- **THEN** usage credits are `{default: 0.05}`

#### Scenario: Neither is found
- **WHEN** `found` is empty
- **THEN** usage carries no credits and every line counts zero
