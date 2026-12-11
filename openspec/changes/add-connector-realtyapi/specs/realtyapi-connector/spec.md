# realtyapi-connector (delta)

## ADDED Requirements

### Requirement: RealtyAPI provider definition
The realtyapi provider SHALL declare name `realtyapi`, auth
`presets.auth.header("x-realtyapi-key")`, NO provider baseUrl, a single
`default` credit pool labelled "RealtyAPI request credits", 60 s request
and run timeouts, and a provider-level `output.fromError` that reads
`error`, then `message`.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly the 15 `realtyapi#zillow/*`, `realtyapi#realtor/*` and
  `realtyapi#redfin/*` ids exist, each with `request.url` on its own
  site's host (`zillow.`, `realtor.`, `redfin.realtyapi.io`)

### Requirement: One credit per call with a result
Every endpoint SHALL inherit the provider's PER_UNIT·RESULT model of 1
`default` credit, its one-call estimate, and its single evidence fn. The
evidence SHALL record 0 for a coded failure and otherwise 1 only when the
body carries the endpoint's result.

#### Scenario: Hit
- **WHEN** a run returns 200 with the endpoint's result
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`

#### Scenario: Miss
- **WHEN** a run returns 200 with a `404:`/`500:` message, a Redfin
  `status` of `error` or `404`, an empty result list, a null zpid, a null
  `priceHistory`, or an empty `aboveTheFold`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Coded failure with a partial result
- **WHEN** Redfin details answer 200 with `status: error`, a `500:`
  message and a non-empty `aboveTheFold`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Key rejected
- **WHEN** the vendor answers 401 or 402 `{error}`
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}` and output `{message, raw}`

### Requirement: Faithful input mirrors
Every query schema SHALL be strict, mirror the vendor's public spec
(`https://<site>.realtyapi.io/openapi.json`) with optionality only, and
put page bounds at the binding: Zillow `page` 1-5, Realtor.com
`resultCount` 1-200, Redfin `resultCount` 1-1000. `zillow/pricehistory`
SHALL require at least one of `byzpid`, `byurl`, `byaddress`. Digit-only
ids (`zpid`, Realtor.com `property_id`, Redfin `property_id` and
`listing_id`) SHALL be pattern-checked.

#### Scenario: Unknown key rejected
- **WHEN** a caller passes a key the vendor does not take
- **THEN** the run fails with INVALID_INPUT before any network call
