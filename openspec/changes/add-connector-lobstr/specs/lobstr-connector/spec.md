# lobstr-connector (delta)

## ADDED Requirements

### Requirement: One endpoint per operation that runs without an account
The connector SHALL expose one endpoint per lobstr.io operation whose
contract does not require a connected site account, each a single
`POST https://api.lobstr.io/v2/run` with Bearer auth, its id
`lobstr#<source>/<resource>/<verb>` with the source kebab-cased, and SHALL
NOT declare a lifecycle.

#### Scenario: The wire body carries the operation
- **WHEN** `lobstr#google-maps/places/search` runs with
  `{options: {query: "restaurants in Lyon"}}`
- **THEN** the body sent is `{options: {query: "restaurants in Lyon"},
  source: "google_maps", operation: "places/search"}`

### Requirement: The vendor's credit count is the claim and the balance never leaves
`usage.credits` SHALL declare one pool, `default`, in lobstr.io credits.
The provider `usage.consolidate` SHALL claim `cost.credits` when it is a
number and SHALL remove `cost` and `balance` from the output.

#### Scenario: A page settles the vendor's count
- **WHEN** an endpoint answers 200 with `count: 2` and `cost.credits` equal
  to its card
- **THEN** `usage` is `{credits: {default: <card>}, evidence: {PAGE: 1}}`
  and the output has neither `cost` nor `balance`

#### Scenario: An empty page is free
- **WHEN** an endpoint answers 200 with `count: 0` and `cost.credits: 0`
- **THEN** no credit is billed

### Requirement: Account-level errors never describe the account
`output.fromError` SHALL replace the message of `insufficient_credits`,
`invalid_api_key`, `concurrency_limit` and `balance_unavailable` and SHALL
NOT relay their raw body.

#### Scenario: No credits left
- **WHEN** lobstr.io answers 402 `insufficient_credits`
- **THEN** usage is zero and the output does not state the credits left
