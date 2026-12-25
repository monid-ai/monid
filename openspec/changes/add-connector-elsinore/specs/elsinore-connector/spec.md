# elsinore-connector (delta)

## ADDED Requirements

### Requirement: Elsinore provider definition
The elsinore provider SHALL declare name `elsinore`, `request.baseUrl`
`https://api.elsinore.app/v1`, an empty credential shape with an
`auth.inject` that returns the request unchanged, and usage model `FREE`
for every endpoint (the compiler synthesizes the one shared empty usage
fn; no `consolidate`).

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `elsinore#stores`, `elsinore#resolve`,
  `elsinore#events`, `elsinore#stores/{seller_id}/events` and
  `elsinore#stores/{seller_id}/products` exist, all `GET`

#### Scenario: Free settle
- **WHEN** any elsinore endpoint returns 200
- **THEN** usage is `{credits: {}, evidence: {}}`

#### Scenario: Errors are data
- **WHEN** the API answers non-2xx (a blank `#resolve` input is a 400; a
  store the API no longer publishes is a 404 on the store paths)
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}`

### Requirement: Faithful input mirrors
Inputs SHALL mirror the API: `seller_id` matches `^\d{5,25}$`; `limit` is
an integer 1..200; `before` is an integer >= 1; `sort` is one of `new`,
`rising`, `sold`; `#resolve` requires `url` of 1..500 characters;
`#stores` accepts optional `ids` of at most 120 comma-separated seller
ids. Every query and path object SHALL be strict.

#### Scenario: Too many ids rejected
- **WHEN** a caller passes 121 seller ids to `elsinore#stores`
- **THEN** the run fails with INVALID_INPUT before any network call

#### Scenario: Unknown sort rejected
- **WHEN** a caller passes a `sort` outside `new`, `rising`, `sold` to
  `elsinore#stores/{seller_id}/products`
- **THEN** the run fails with INVALID_INPUT before any network call
