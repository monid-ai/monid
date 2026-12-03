# tolca-connector (delta)

## ADDED Requirements

### Requirement: Tolca provider definition

The tolca provider SHALL declare name `tolca`, `request.baseUrl`
`https://tolca.tonbot.ca`, auth `presets.auth.header("x-tolca-partner-key")`,
timeouts 60 s request / 60 s run, and credit pool `default` ("US dollars").
It SHALL NOT declare a lifecycle, an `input.toRequest`, a
`usage.consolidate`, a `usage.estimate` or `usage.evidence`, or any output
hook.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 4 `tolca#...` docs exist: `tolca#v1/sanctions-check`,
  `tolca#v1/verify-business`, `tolca#v1/company-enrich`,
  `tolca#v1/payment-check`
- **AND** each `request.url` is `https://tolca.tonbot.ca/partner` followed
  by the id's path, method POST, with the same `auth.inject` fn key

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a non-2xx answer (401 invalid or expired
  key, 429 daily quota, 400 bad input, company-enrich 404 no website)
- **THEN** `isProviderError` is true and usage is
  `{credits: {}, evidence: {}}`

### Requirement: Flat list-price billing

Each endpoint SHALL be `PER_CALL` against the `default` pool at Tolca's
published list price: sanctions-check 0.005, verify-business 0.05,
company-enrich 0.02, payment-check 0.01.

#### Scenario: A 2xx bills one call at list price

- **WHEN** any endpoint answers 2xx
- **THEN** usage is `{credits: {default: <price>}, evidence: {CALL: 1}}`
- **AND** the output is the vendor's body unchanged

### Requirement: Input mirrors

The body schemas SHALL mirror the published OpenAPI: sanctions-check
requires `name` (optional ISO alpha-2 `country`); verify-business requires
`name` (optional `country`, `region`); company-enrich takes optional
`domain`, `name`, `city`, `country`, `lang` (`en` | `fr`),
`official_checks`; payment-check takes optional `requirements`,
`payment_required`, `url`, `method`, `network`, `seller_name`,
`seller_country`, `first_payment_check`, `live_seller_check`, `exposure`,
where an `accepts` entry requires `network`, `payTo` and `asset`. The
company-enrich binding SHALL require `domain` or `name` (both allowed); the
payment-check binding SHALL require exactly one of `requirements`,
`payment_required` or `url`.

#### Scenario: Invalid input never reaches the wire

- **WHEN** a body breaks its mirror (no `name`, a three-letter `country`,
  `lang: "de"`, an `accepts` entry without `network`, a company-enrich
  body with neither `domain` nor `name`, a payment-check body with no
  selector or with two)
- **THEN** the run fails with INVALID_INPUT before any request
