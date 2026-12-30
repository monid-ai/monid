# korzy-connector (delta)

## ADDED Requirements

### Requirement: Korzy provider definition with shared net-credit consolidation

The `korzy` provider SHALL declare name `korzy`, `request.baseUrl`
`https://api.korzy.co`, auth `presets.auth.bearer()`, timeouts 60 s request /
70 s run, credit pool `default` ("Korzy credits"), and a provider-level
`usage.consolidate` that plucks `$.credits` from the response root and claims
`Math.max(0, charged - (refunded ?? 0))` when positive (omitting the pool when
zero so FREE endpoints and fully-refunded batches fall back to the derived
fold).

#### Scenario: Root credits receipt is stripped while nested catalog prices survive

- **WHEN** `GET /v1/layers` returns `credits: { charged: 0, refunded: 0 }`
  alongside `lookup.credits: 1` and `layers[].credits`
- **THEN** usage is `{ credits: {}, evidence: {} }`, top-level `credits` is
  absent from the output, and `lookup.credits` remains `1`

#### Scenario: Partial refunds settle on net credits with no mismatch

- **WHEN** `POST /v1/lookup` returns `credits: { charged: 5, refunded: 3 }`
  with `not_covered` entries for `fiber_routes` and `parcel.terrain`
- **THEN** usage is `{ credits: { default: 2 }, evidence: { lookup: 1, layer: 1 } }`
  with no `mismatch`

#### Scenario: Unknown coverage on partial layers is charged

- **WHEN** `POST /v1/lookup` returns `coverage` entries with `status: "unknown"`
- **THEN** those layers count toward `evidence.layer` and match Korzy's charge

#### Scenario: Fully-failed batch settles at zero

- **WHEN** `POST /v1/batch` returns HTTP 200 with every item carrying `error`
  and `credits: { charged: 2, refunded: 2 }`
- **THEN** usage is `{ credits: {}, evidence: {} }` with no `mismatch`

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint returns HTTP 401 or 404
- **THEN** `isProviderError` is true and usage is `{ credits: {}, evidence: {} }`

### Requirement: Faithful input schemas without org-opt-in owner fields

Shared schemas SHALL mirror Korzy's published OpenAPI (`at` layers, `near`
layers, `parcel` field groups excluding `owner`, `parcel.include`, `point`,
`address`) with optionality only; server defaults (`at: ["parcel"]`,
`near: {}`) SHALL be materialized at the endpoint binding so `usage.estimate`
reads exact effective selections.

#### Scenario: Invalid layer or owner group is rejected before the wire

- **WHEN** a caller passes an unknown `at` layer or `parcel.fields: ["owner"]`
- **THEN** the engine rejects the input with `INVALID_INPUT` before making any
  HTTP request
