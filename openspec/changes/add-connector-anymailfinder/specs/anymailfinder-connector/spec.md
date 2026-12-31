# anymailfinder-connector (delta)

## ADDED Requirements

### Requirement: Anymail Finder provider definition
The anymailfinder provider SHALL declare name `anymailfinder`,
`request.baseUrl` `https://api.anymailfinder.com/v5.1`, auth
`presets.auth.header("Authorization")`, 90 s request and run timeouts, a
single `default` credit pool labelled "Anymail Finder credits", and a
provider-level `output.fromError` that reads `message` and `error` from
the envelope.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `anymailfinder#find-email/person` (Find Person Email),
  `anymailfinder#find-email/decision-maker` (Find Decision Maker Email),
  `anymailfinder#find-email/company` (Find Company Emails),
  `anymailfinder#verify-email` (Verify Email) and
  `anymailfinder#reverse-email-lookup` (Reverse Email Lookup) exist, each a
  `POST` to the vendor path under `people-enrichment`

#### Scenario: The caller's body goes to the vendor path
- **WHEN** `find-email/person` runs with
  `{"domain": "example.com", "full_name": "Jane Doe"}`
- **THEN** one `POST https://api.anymailfinder.com/v5.1/find-email/person`
  is sent with that JSON body and the key as the raw `Authorization` value

### Requirement: The finds and verify wait out a slow mail server
`find-email/person`, `find-email/decision-maker`, `find-email/company` and
`verify-email` SHALL stay synchronous with a 180 s request and a 190 s run
timeout, and each description SHALL say "Most lookups answer in seconds; a
slow mail server can take up to 3 minutes." `reverse-email-lookup` SHALL
keep the provider's 90 s request and run timeouts.

#### Scenario: Compiled timeouts
- **WHEN** the bundle is compiled
- **THEN** the four docs carry `timeouts` `{requestMs: 180000, runMs:
  190000}` and no `lifecycle.poll`, and `reverse-email-lookup` carries
  `{requestMs: 90000, runMs: 90000}`

### Requirement: Per-endpoint credits
`find-email/person` SHALL consume 1 `default` credit per result,
`find-email/decision-maker` 2, `find-email/company` 1, `verify-email` 0.2
and `reverse-email-lookup` 2, each holding one result.

#### Scenario: A found result
- **WHEN** a `find-email/decision-maker` run returns 200 with
  `email_status` `valid` and `credits_charged: 2`
- **THEN** usage is `{credits: {default: 2}, evidence: {RESULT: 1}}` and
  the output has every field but `credits_charged`

### Requirement: Only found results the vendor charged are billed
A run SHALL count 1 result only when the vendor found something and
`credits_charged` is not 0. Found SHALL mean `email_status` `valid`
(person, decision maker), a non-empty `valid_emails` (company),
`email_status` `valid` or `invalid` (verify) and `person_status` `found`
(reverse lookup).

#### Scenario: Misses are free whatever the receipt says
- **WHEN** a find or a reverse lookup returns 200 with `not_found`,
  `blacklisted` or any other status, with any `credits_charged`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A risky verdict is free
- **WHEN** a `verify-email` run returns 200 with `email_status` `risky`
  and `credits_charged: 0.2`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A valid or invalid verdict costs 0.2
- **WHEN** a `verify-email` run returns 200 with `email_status` `invalid`
  and `credits_charged: 0.2`
- **THEN** usage is `{credits: {default: 0.2}, evidence: {RESULT: 1}}`

#### Scenario: A 30-day repeat is free
- **WHEN** any endpoint returns a found result with `credits_charged: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A missing receipt is not a free result
- **WHEN** any endpoint returns a found result whose `credits_charged` is
  missing, not a number, or negative
- **THEN** the run counts 1 result at the endpoint's credits

### Requirement: A billed answer settles its receipt
`usage.consolidate` SHALL remove `$.credits_charged` from every output.
On an answer that counts 1, a `credits_charged` above 0 SHALL be the
claim, so the run settles what the vendor charged and a receipt off the
endpoint's credits carries the card's count as `usage.mismatch.derived`.
Every other answer SHALL claim nothing, so the evidence settles.

#### Scenario: A receipt off the card on a found result
- **WHEN** a `find-email/person` run returns 200 with `email_status`
  `valid` and `credits_charged: 3`
- **THEN** usage is `{credits: {default: 3}, evidence: {RESULT: 1},
  mismatch: {derived: {default: 1}}}`, one `usage mismatch` warning is
  logged, and the output has no `credits_charged`

#### Scenario: A receipt above zero on a free answer
- **WHEN** an answer that counts 0 carries `credits_charged: 1`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}` and the output
  has no `credits_charged`

### Requirement: The platform account's refusals read neutrally
A vendor 401 or 402 SHALL answer HTTP 503 with
`{"error": "provider_unavailable", "message": "The provider is temporarily
unavailable. Please try again later."}` digested by `fromError`, keep the
vendor status as `providerHttpStatus`, log one ERROR, and bill nothing.
Every other vendor error SHALL pass through as data at zero usage.

#### Scenario: The platform's credits run out
- **WHEN** the vendor answers 402 `upgrade_needed`
- **THEN** the run completes with httpStatus 503, providerHttpStatus 402,
  output `{message, error_code: "provider_unavailable", raw}` with no
  vendor text, usage `{credits: {}, evidence: {}}`, and one ERROR log

#### Scenario: Other vendor errors pass through
- **WHEN** the vendor answers 400 `bad_request` naming a missing field
- **THEN** the run completes with httpStatus 400 and output
  `{message, error_code: "bad_request", raw}` carrying the vendor's
  message, at zero usage

### Requirement: Faithful input mirrors
Each body SHALL mirror the v5.1 OpenAPI document and be strict.
`find-email/person` SHALL require `linkedin_url`, or a company (`domain`
or `company_name`) with a name (`full_name`, or `first_name` +
`last_name`). `find-email/decision-maker` SHALL require a company and
`decision_maker_category` (1 to 5 non-empty strings). `find-email/company`
SHALL require a company and mirror `email_type` (`any`|`generic`|
`personal`). `verify-email` and `reverse-email-lookup` SHALL require
`email`.

#### Scenario: Unknown fields are refused
- **WHEN** any endpoint receives a key its schema does not list
- **THEN** the run fails `INVALID_INPUT` before any vendor call
