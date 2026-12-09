# scrappa-connector (delta)

## ADDED Requirements

### Requirement: Scrappa provider definition

The scrappa provider SHALL declare name `scrappa`, `request.baseUrl`
`https://scrappa.co/api`, a static `Accept: application/json` header, auth
`presets.auth.header("X-API-KEY")`, timeouts 120 s request / 125 s run, a
credit pool `default` ("Scrappa credits"), a lifecycle `start` that makes
the one call and relays `X-Credits-Charged` into state, a
`usage.consolidate` that claims it, an `input.toRequest` that sends
booleans as `1` / `0`, and an `output.fromError`.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 37 `scrappa#...` docs exist, each with a `request.url`
  beginning `https://scrappa.co/api/`, the same `auth.inject` fn key,
  `timeouts.requestMs` 120000 and `timeouts.runMs` 125000
- **AND** every doc declares the lifecycle `start` of the provider and the
  provider's `usage.consolidate`

#### Scenario: The key travels in one header

- **GIVEN** a resolved `apiKey` credential
- **WHEN** any scrappa endpoint runs
- **THEN** the wire request carries it as `X-API-KEY` and nowhere else

### Requirement: Identities are the vendor's paths

Every endpoint's identity SHALL derive from `request.path`, with no
explicit `endpoint`.

#### Scenario: The 37 ids

- **WHEN** the bundle compiles
- **THEN** the scrappa ids are exactly the 37 listed in the proposal, for
  example `scrappa#google/news`, `scrappa#maps/reviews` and
  `scrappa#amazon/product/{asin}`

#### Scenario: The ids are locked

- **WHEN** the compiled bundle is compared with
  `connectors/ids.lock.json`
- **THEN** each of the 37 ids is present in the lock and none is reported
  new, removed, or renamed

### Requirement: Usage follows the vendor's stated charge

The provider SHALL declare the default card `PER_UNIT·RESULT`, one credit
of `default`, with an estimate of one call and an evidence fn that counts
the call 1, or 0 when the relayed `X-Credits-Charged` is exactly `0`. Its
`usage.consolidate` SHALL claim `{default: <charge>}` when the header is a
positive integer and claim nothing otherwise. Endpoints inherit the card,
the estimate and the evidence unless they declare their own.

#### Scenario: The stated charge settles

- **WHEN** an endpoint on the default card answers 200 with
  `X-Credits-Charged: 1`
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`
- **AND** the output is the vendor body unchanged

#### Scenario: A charge the card does not know settles as charged

- **WHEN** an inheriting endpoint answers 200 with `X-Credits-Charged: 3`
- **THEN** `usage.credits` is `{default: 3}` and `usage.mismatch.derived`
  is `{default: 1}`

#### Scenario: A free 2xx settles at zero

- **WHEN** an endpoint on the default card answers 200 with
  `X-Credits-Charged: 0`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A missing or malformed header leaves the card to settle

- **WHEN** an endpoint on the default card answers 200 with no
  `X-Credits-Charged` header, or with a value that is not a non-negative integer
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}` with
  no `mismatch`

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 401, 403, 422 or 503
- **THEN** `isProviderError` is true and usage is
  `{credits: {}, evidence: {}}`

### Requirement: Maps reviews states its own card

`scrappa#maps/reviews` SHALL be `PER_UNIT·PAGE`, one credit per page, with
an estimate of `pages` and an evidence of the stated charge (`pages`
without the header). The endpoint binds `pages` to 1 when the caller omits
it, so the estimate reads the validated value.

#### Scenario: Pages fetched

- **GIVEN** a `maps/reviews` input with `pages: 3`
- **WHEN** the vendor answers 200 with `X-Credits-Charged: 2`
- **THEN** usage is `{credits: {default: 2}, evidence: {PAGE: 2}}`

### Requirement: Booleans reach the wire as 1 and 0

The provider's `input.toRequest` SHALL send a boolean query value as `"1"`
for true and `"0"` for false and SHALL leave every other value unchanged.

#### Scenario: A boolean query parameter

- **GIVEN** `only_active: true` on `scrappa#google-trends/trending-now`
- **WHEN** the endpoint runs
- **THEN** the wire request carries `only_active=1`

### Requirement: Inputs are strict mirrors of the vendor OpenAPI

Every input object the endpoint declares (`queryParams`, `pathParams`,
`body`) SHALL be `.strict()` and SHALL mirror the vendor's published
parameters as read on 2026-12-08, with the bounds, enums, patterns and date
formats the vendor states and with optionality only: no `.default()` and no
transform. The vendor's alias parameters are not mirrored. The binding in
`endpoint.ts` states the rules the mirror cannot: an at-least-one-of rule is
a `z.union` of `.required` arms, and a default is bound only where the
vendor documents it (`maps/reviews` `pages`). Rules between parameters
(for example `q` against `topic_token`) are stated in `meta.notes` and
enforced by the vendor's 4xx, which costs nothing.

#### Scenario: A misspelled or unknown field

- **WHEN** an input carries a key the declared parameter object does not
  contain, omits a required key, or sends a value outside an `enum`, a
  pattern or a date format
- **THEN** the run fails with INVALID_INPUT before any request leaves

#### Scenario: An undeclared parameter group

- **WHEN** an input fills a parameter group the endpoint declares no schema
  for (for example `pathParams` on `google/news`)
- **THEN** that group is not validated, because no schema is declared for
  it, and its keys may still reach the request; the strict check applies
  only to declared parameter objects, so callers send only declared groups

### Requirement: Errors are digested

`output.fromError` SHALL answer `{message, code?, raw}` where `message` is
the body's `error` string, else `error.message`, else `message`, else
"Scrappa API error"; `code` is the body's `code`, else `error_code`, else
`error.code`, kept only when it is a string (a numeric code is left out of
the digest and stays in `raw`); and `raw` is the vendor body.

#### Scenario: The three body shapes

- **WHEN** the vendor answers `{error, code, status}`,
  `{error: {code, message}, ...}`, or `{message, errors}`
- **THEN** the digest carries the matching `message` (and `code` where the
  body has one) with the body under `raw`

### Requirement: Every endpoint is tested against a recorded fixture

Every endpoint SHALL carry an `endpoint.test.ts` that replays a recorded
`happy` fixture and asserts the usage, the untouched body and a non-empty
main result group, plus a live test gated on
`SCRAPPA_CREDENTIALS_API_KEY`.

#### Scenario: Replay

- **WHEN** `deno task test` runs with no network
- **THEN** all 37 endpoint replay tests and the provider suite pass

#### Scenario: Live

- **GIVEN** `SCRAPPA_CREDENTIALS_API_KEY` is set
- **WHEN** `deno task test:live connectors/scrappa/` runs
- **THEN** every endpoint answers a non-error result of the expected shape
  and settles its card
