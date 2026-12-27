# serpwiz-connector (delta)

## ADDED Requirements

### Requirement: SerpWiz provider definition
The serpwiz provider SHALL declare name `serpwiz`, `request.baseUrl`
`https://api.serpwiz.com`, auth `presets.auth.header("X-API-Key")`, and a
single `default` credit pool labelled "US dollars". It SHALL NOT
declare a `usage.consolidate`, an `input.toRequest`, an
`output.fromError` or a lifecycle.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `serpwiz#v1/google/search` and
  `serpwiz#v1/google/maps` exist, with `request.url`
  `https://api.serpwiz.com/v1/google/search` and
  `https://api.serpwiz.com/v1/google/maps`

### Requirement: Flat per-call billing
Both endpoints SHALL be `PER_CALL`, consuming `0.0001125` `default`
credits (US dollars) per successful run, with `CALL: 1` as the evidence
quantity. Vendor non-2xx SHALL be zero-billed.

#### Scenario: Search settle
- **WHEN** a `serpwiz#v1/google/search` run returns 200
- **THEN** usage is `{credits: {default: 0.0001125}, evidence: {CALL: 1}}`

#### Scenario: Maps settle
- **WHEN** a `serpwiz#v1/google/maps` run returns 200 with any number of
  places
- **THEN** usage is `{credits: {default: 0.0001125}, evidence: {CALL: 1}}`

#### Scenario: Provider error
- **WHEN** either endpoint receives a 401 from the vendor
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is the vendor's body
  unchanged

### Requirement: Strict query mirrors
Both endpoints SHALL declare `.strict()` `queryParams` mirroring the
vendor's documented parameters, with the documented bounds (`page`
1-100; `num` 1-200; `zoom` 1-21; `radius_km` at most 100; `max_reviews`
1-1000; `max_images` 1-20; extras flags 0 or 1).

#### Scenario: Schema gate
- **WHEN** a run passes an undocumented key (e.g. `num` on search) or an
  out-of-range value
- **THEN** the run fails `INVALID_INPUT` before any request leaves
