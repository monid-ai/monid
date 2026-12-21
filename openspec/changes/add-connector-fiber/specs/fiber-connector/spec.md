# fiber-connector (delta)

## ADDED Requirements

### Requirement: Six endpoints, one key, one pool
The provider SHALL declare `https://api.fiber.ai/v1`, the `x-api-key`
header, and one pool of Fiber credits. Every endpoint SHALL be a
synchronous POST. Each def SHALL declare `endpoint`, so its id is the
native Monid endpoint path, not the Fiber path.

#### Scenario: The bundle compiles
- **WHEN** the bundle compiles
- **THEN** it carries `fiber#person/live-profile`,
  `fiber#company/live-profile`, `fiber#person/by-email`,
  `fiber#person/contact-lite`, `fiber#person/match`, and
  `fiber#company/match`, sharing one auth fn, one consolidate fn, and
  one fromError fn, and `connectors/ids.lock.json` lists exactly these
  six fiber ids

### Requirement: Inputs are strict
Every binding SHALL reject a top-level body field its schema does not
declare. Fiber reads a body `apiKey` before the `x-api-key` header, so
no caller field may reach Fiber unless the schema names it.

#### Scenario: A caller sends its own key
- **WHEN** a reverse email lookup is called with
  `{"emailAddress": "a@b.com", "apiKey": "sk_live_x"}`
- **THEN** the run fails with `INVALID_INPUT` and no request reaches Fiber

### Requirement: The vendor's receipt is the claim and never reaches the caller
The provider `consolidate` SHALL pluck `$.chargeInfo` out of every 2xx
payload and claim `chargeInfo.creditsCharged` as the `default` pool. The
caller's output SHALL NOT carry `chargeInfo` or its `lowCreditAlert`.

#### Scenario: A live profile lookup
- **WHEN** the profile lookup answers 200 with `found: true` and
  `chargeInfo.creditsCharged: 2`
- **THEN** `usage` is `{credits: {default: 2}, evidence: {RESULT: 1}}`
  and the output has no `chargeInfo`

#### Scenario: The claim disagrees with the card
- **WHEN** a lite reveal asks for and finds two email types and a phone,
  but the receipt says 3 credits
- **THEN** `usage.credits` is `{default: 3}` (the claim wins) and
  `usage.mismatch.derived` is `{default: 4}`

### Requirement: A receipt of zero bills zero
When the receipt says Fiber charged nothing (`chargeInfo.method` is
`free` or `credits-refunded`, or `chargeInfo.creditsCharged` is 0),
every endpoint's evidence SHALL count zero on every line. The engine
prunes a zero claim and falls back to the card, so the count itself
must be zero.

#### Scenario: A live profile served from Fiber's saved copy
- **WHEN** the profile lookup answers 200 with `found: true` and
  `chargeInfo: {method: "free", creditsCharged: 0}`
- **THEN** `usage` is `{credits: {}, evidence: {RESULT: 0}}` and the
  output carries `servedFromCache: true`

### Requirement: A live lookup of a missing profile or company is billed
The two live-profile endpoints SHALL run Fiber's call in an endpoint
`lifecycle.start`. A Fiber 404 whose JSON `message` starts with
`The requested profile was not found` or
`The requested company was not found` (case-insensitive) SHALL complete
as HTTP 200 with `providerHttpStatus` 404 and output
`{output: {found: false, message}}`, and SHALL count one lookup
(2 credits): Fiber charges it and sends no receipt.

#### Scenario: A slug that does not exist
- **WHEN** a live profile lookup answers 404
  `{"message": "The requested profile was not found. Please check the profile's identifier!"}`
- **THEN** the run completes with HTTP 200 and output
  `{output: {found: false, message: "The requested profile was not found. Please check the profile's identifier!"}}`,
  and `usage` is `{credits: {default: 2}, evidence: {RESULT: 1}}`

### Requirement: A live-lookup miss keeps Fiber's receipt
When Fiber's not-found 404 carries a `chargeInfo` object, the completed
output SHALL keep it, so the claim and the zero-receipt rule apply to
the miss as to any answer.

#### Scenario: A not-found that carries a free receipt
- **WHEN** a live profile lookup answers 404 with Fiber's not-found
  message and `chargeInfo: {method: "free", creditsCharged: 0}`
- **THEN** the run completes with HTTP 200 and output
  `{output: {found: false, message}}`, without `chargeInfo`, and `usage`
  is `{credits: {}, evidence: {RESULT: 0}}`

### Requirement: Any other live-lookup error stays an error
On the live-profile endpoints, every other non-2xx SHALL complete with
Fiber's status as a provider error with zero usage. A 404 whose message
is not Fiber's not-found message SHALL also log a warning, so a change
of Fiber's wording shows at once.

#### Scenario: A gateway 404
- **WHEN** a live company lookup answers 404 `{"message": "Not Found"}`
- **THEN** `isProviderError` is true, `usage` is
  `{credits: {}, evidence: {}}`, and a warning is logged

### Requirement: Live lookups and the reverse lookup count one
`person/live-profile` and `company/live-profile` SHALL count 1 lookup
per answer, found or not. `person/by-email` SHALL count 1 when
`output.data` is non-empty and 0 otherwise.

#### Scenario: A miss is free
- **WHEN** a reverse email lookup answers 200 with an empty `data`
- **THEN** `usage` is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A disposable domain is rejected for free
- **WHEN** a reverse email lookup of `asdfghjkl@mailinator.com` answers
  200 with an empty `data`, a `rejection` whose `reason` is
  `disposable_or_anonymous_email`, and `creditsCharged` 0
- **THEN** `isProviderError` is false, `usage` is
  `{credits: {}, evidence: {RESULT: 0}}`, and the output keeps the
  `rejection`

### Requirement: Lite reveal counts the kinds it asked for
`person/contact-lite` SHALL count `email` as the email types the
request asked for that came back with a non-empty `emailAddress` (0-2),
and `phone` as 1 when phones were asked for and a non-empty
`phoneNumber` came back. `unmatchedWorkEmails` SHALL NOT count.

#### Scenario: Every type requested and found
- **WHEN** the lite reveal asks for work, personal, and phone, and all
  three come back
- **THEN** `usage` is `{credits: {default: 4}, evidence: {email: 2, phone: 1}}`

#### Scenario: A kind nobody asked for
- **WHEN** the lite reveal asks for phones only, and Fiber also returns a
  work email
- **THEN** `usage.evidence` is `{email: 0, phone: 1}`

### Requirement: Matches count searches and people
`company/match` SHALL count 1 search when `output.data` is non-empty
and 0 otherwise, however many companies came back. `person/match` SHALL
count `lookup` as the people in `output.data`, at most `numProfiles`,
and `live_fetch` as the same number when `liveFetch` is set.

#### Scenario: A company search returns six companies
- **WHEN** company match with `numCompanies: 10` answers 200 with six
  companies in `output.data`
- **THEN** `usage` is `{credits: {default: 2}, evidence: {RESULT: 1}}`

#### Scenario: Fiber returns more people than asked
- **WHEN** person match with `numProfiles: 2` and `liveFetch: true`
  answers 200 with three people in `output.data`
- **THEN** `usage.evidence` is `{lookup: 2, live_fetch: 2}`

### Requirement: Estimates hold Fiber's own upfront ceiling
Estimates SHALL read the materialized defaults:
- each live lookup holds 1 lookup; a reverse email lookup holds 1 hit.
- lite `email` is the number of requested email types and `phone` is 1
  when phones were requested.
- company match holds 1 search, whatever `numCompanies` is.
- person match holds `numProfiles` lookups, plus as many live fetches
  when `liveFetch` is set.

#### Scenario: Default lite reveal
- **WHEN** a lite reveal names only a LinkedIn identifier
- **THEN** the estimate is `{credits: {default: 1}, evidence: {email: 1, phone: 0}}`

#### Scenario: Ten companies requested
- **WHEN** company match is estimated with `numCompanies: 10`
- **THEN** the estimate is `{credits: {default: 2}, evidence: {RESULT: 1}}`

### Requirement: Lite reveal stays synchronous
The lite reveal binding SHALL accept only `patience` MINIMUM, LOW and
MEDIUM. HIGH, EXTREME and MAXIMUM SHALL fail with `INVALID_INPUT`.

#### Scenario: A slow patience level
- **WHEN** a lite reveal is called with `patience: "HIGH"`
- **THEN** the run fails with `INVALID_INPUT`

### Requirement: Person match takes every profile identifier Fiber documents
`profileIdentifier` SHALL accept `linkedinSlug`, `linkedinUrl`,
`userID`, and `crunchbaseSlug`.

#### Scenario: A Crunchbase slug
- **WHEN** person match is called with
  `profileIdentifier: {identifier: "crunchbaseSlug", value: "patrick-collison"}`
- **THEN** the input is valid and reaches Fiber unchanged

### Requirement: Account data never reaches the output
Success output SHALL NOT carry `chargeInfo`, the top-level `advice`, or
any `custom_data` at any depth. A found live profile or company SHALL
carry `servedFromCache`: true when the receipt says Fiber charged
nothing, false otherwise.

#### Scenario: A person match with organization data
- **WHEN** person match answers 200 with `advice` at the top level and
  `custom_data` inside each profile
- **THEN** the output has neither field, and the rest of each profile is
  unchanged

### Requirement: Vendor errors are data, with the message only
A non-2xx Fiber response, other than the live-lookup not-found above,
SHALL settle as a provider error with zero usage. `fromError` SHALL
return `{message, error?}` and never the raw body. A message about the
call or its target (opted out, cannot be resolved, rate limited,
invalid input) SHALL pass through as Fiber wrote it.

#### Scenario: An opted-out email
- **WHEN** a reverse email lookup answers 410 `{message}`
- **THEN** `isProviderError` is true, `usage` is
  `{credits: {}, evidence: {}}`, and the output carries Fiber's message

#### Scenario: An address that cannot be resolved
- **WHEN** a reverse email lookup answers 404
  `{"message": "This email cannot be resolved to a person: junk_username"}`
- **THEN** `isProviderError` is true, `usage` is
  `{credits: {}, evidence: {}}`, and the output carries Fiber's message

### Requirement: Fiber's routing 404 names no route
Fiber's routing 404 message (`Route <METHOD>:<path> not found`) SHALL
become `Upstream route not found`.

#### Scenario: Fiber's routing 404
- **WHEN** a live company lookup answers 404
  `{"message": "Route POST:/v1/linkedin-live-fetch/company/single not found"}`
- **THEN** `isProviderError` is true, `usage` is
  `{credits: {}, evidence: {}}`, and the error message is
  `Upstream route not found`

### Requirement: Errors about Monid's Fiber account are neutral
An error whose body carries `outOfCreditsAlert`, or whose message names
the API key or says the account lacks credits ("insufficient credits",
"out of credits", "not enough credits", "top up"), describes Monid's own
Fiber account. It SHALL become
`{code: "provider_unavailable", message: "Service temporarily unavailable. Retry later."}`.
A message that only mentions credits, such as an opt-out saying no
credits are charged, is about the call and keeps Fiber's wording.

#### Scenario: Monid's Fiber account is out of credits
- **WHEN** any endpoint answers 402
  `{"message": "...", "outOfCreditsAlert": {"availableCredits": 0, "getMoreCreditsUrl": "..."}}`
- **THEN** `isProviderError` is true, `usage` is
  `{credits: {}, evidence: {}}`, and the output is the neutral
  `provider_unavailable` error with no balance and no URL
