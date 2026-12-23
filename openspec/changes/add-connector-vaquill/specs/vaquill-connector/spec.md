# vaquill-connector (delta)

## ADDED Requirements

### Requirement: Vaquill provider definition with the shared vendor meter

The vaquill provider SHALL declare name `vaquill`, `request.baseUrl`
`https://api.vaquill.ai/api/v1`, auth `presets.auth.bearer()`, timeouts 60 s
request / 60 s run, credit pool `default` ("Vaquill credits"), and a
provider-level `usage.consolidate` that plucks the `creditsConsumed`
receipt out of the output (at the top level, or under `meta` where the
top level has none) and claims it. The provider SHALL NOT declare a
lifecycle, an `input.toRequest`, an `output.fromResponse` or an
`output.fromError`.

`#search` and `#sections` SHALL raise their own timeouts to 90 s: an
`includeBody` page pulls up to 50 full statute texts beside a hybrid
search and rerank.

#### Scenario: The receipt is the bill

- **WHEN** `POST /us/statutes/search` returns a page reporting
  `creditsConsumed: 4` (recorded before Vaquill's 2026-12-17 price cut)
- **THEN** usage is `{credits: {default: 4}, evidence: {call: 1},
  mismatch: {derived: {default: 2}}}`: the receipt settles, today's card
  rides out as the derived fold, and `creditsConsumed` is absent from the
  output

#### Scenario: A missing or zero receipt bills nothing

- **WHEN** a 2xx response carries no `creditsConsumed` field at all, or
  reports 0
- **THEN** the claim is empty and the derived fold settles at `{}`, because
  every endpoint's evidence counts nothing unless the receipt is a number
  above 0 (zero units bill $0, as monid-services prod settles)

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 401 `{detail}`
- **THEN** `isProviderError` is true, usage is `{credits: {}, evidence: {}}`,
  and the body passes through untouched

### Requirement: Identities are the vendor's own paths

Every endpoint's identity SHALL be its wire path, `{act_id}` placeholder
included, so the endpoint an agent names is the endpoint Vaquill documents.
Folder names are organisational only.

#### Scenario: The seven section reads are named for the section

- **WHEN** the compiled bundle is inspected
- **THEN** it carries `vaquill#us/statutes/section/{act_id}` and its
  `/body`, `/related`, `/changes`, `/cited-by`, `/definitions` and
  `/cross-state` children, each declaring no explicit `endpoint` because
  `request.path` already is the identity

### Requirement: Inputs mirror the published OpenAPI without translation

Every `schema/inputs.ts` SHALL mirror its published request schema with
optionality only: no `.default()` and no invented fields, as strict
objects so an option Vaquill does not offer is refused before the wire.
The vendor's documented defaults that an estimate reads (`limit` 10 and
`includeBody` false on search, `includeBody` false on the batch lookup)
SHALL be materialized at the BINDING in `endpoint.ts`. No endpoint SHALL
declare `input.toRequest`.

#### Scenario: The validated input is the wire request

- **WHEN** any vaquill doc is inspected
- **THEN** `input.toRequest` and `output.fromResponse` are both undefined

#### Scenario: Vendor vocabularies are enforced before the wire

- **WHEN** `vaquill#us/statutes/count` runs with
  `corpusType: "CASE_LAW"`
- **THEN** the run fails INVALID_INPUT before any wire call, because
  `CASE_LAW` is not one of the 39 corpora Vaquill publishes
- **AND** `corpusType: "CFR"` is accepted

#### Scenario: Date filters are real calendar dates

- **WHEN** `changedSince`, `publishedFrom`, `publishedTo` or `asOf` is given
  `2026-02-30`
- **THEN** the run fails INVALID_INPUT before any wire call, because those
  fields are `z.iso.date()` rather than a four-two-two digit pattern

#### Scenario: A list filter accepts one value or many

- **WHEN** `state`, `corpusType`, `actStatus`, `source`, `code`, `chapter`,
  `part` or `agency` is given either a scalar or an array
- **THEN** each is accepted, because that union is the vendor's own shape,
  and an array travels as a repeated query key where the endpoint is a GET

### Requirement: Vaquill's receipt settles every call but the resolver

Every billable endpoint except `#resolve` SHALL settle at Vaquill's
`creditsConsumed` receipt, an empty answer included. Every billable
endpoint's evidence SHALL count nothing unless that receipt is a number
above 0, so a call Vaquill did not charge bills nothing. Behind that gate,
an endpoint whose answer can come back empty SHALL count the answer, 1 or
0, rather than a flat call, so the derived fold (what the `mismatch` log
compares the receipt against) follows Vaquill's refund rule: `#count`,
`#divisions`, `#search`, and the `body`, `related`, `cited-by`,
`definitions` and `cross-state` section reads.

#### Scenario: A refunded miss bills nothing

- **WHEN** `#cross-state` returns an empty `neighbors`, `#definitions` an
  empty `terms`, `#cited-by` an empty `citers`, `#related` no neighbours,
  `#count` a `count` of 0, `#divisions` an empty `divisions`, `#body` no
  text on the date asked, or a filtered `#search` no rows, each with
  `creditsConsumed: 0`
- **THEN** the credits are `{}` and the evidence counts 0

#### Scenario: An empty answer Vaquill charged for is billed

- **WHEN** `#search` returns `results: []` with `creditsConsumed: 4`,
  `#body` answers `available: false` with `creditsConsumed: 6`, or
  `#changes` returns an empty page with `creditsConsumed: 1`
- **THEN** the receipt is the bill

#### Scenario: The price does not scale with the answer

- **WHEN** `#cross-state` returns five equivalent provisions and
  `#definitions` returns forty-eight terms
- **THEN** each derives one answered call, 2 credits

#### Scenario: The estimate quotes the list price

- **WHEN** any endpoint is estimated
- **THEN** the promise counts an answered call, because a pre-run hook
  cannot know whether the corpus holds an answer

### Requirement: A citation in place of an actId adds the lookup

The seven `section/{act_id}` reads and `#sections` SHALL add a 1-credit
`lookup` line for each distinct id that is not shaped like an `actId`
(`ACT_ID_SHAPE`), kept even when the rest of the call is free as long as
Vaquill's receipt is above 0. `#sections` SHALL NOT count the lookup for a
citation Vaquill returns in `notFound`.

#### Scenario: A section read by citation

- **WHEN** `#section/{act_id}` runs with `act_id: "42 USC 1983"`
- **THEN** evidence is `{call: 1, lookup: 1}` and the derived fold is 2

#### Scenario: The lookup outlives an empty answer

- **WHEN** `#cross-state` runs with a citation, finds no equivalent, and
  Vaquill reports `creditsConsumed: 1` for the lookup
- **THEN** evidence is `{call: 0, lookup: 1}` and the derived fold is 1

### Requirement: The batch endpoints bill on their own measured bases

`vaquill#us/statutes/sections` SHALL count sections RETURNED, and
`vaquill#us/statutes/resolve` SHALL count citations RESOLVED, 1 credit
each, declining Vaquill's claim (which covers misses too) and counting 0
when Vaquill's receipt is 0 or absent.

#### Scenario: A batch lookup refunds the ids it could not resolve

- **WHEN** `#sections` is given one resolvable and one nonexistent `actId`
- **THEN** evidence is `{section: 1}`, the derived fold is 1, and the
  unresolved id is reported in `notFound`

#### Scenario: A batch resolve does not bill the miss

- **WHEN** `#resolve` is given one resolvable and one nonsense citation,
  which Vaquill bills for both with `resolvedCount: 1`
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`, with
  no `mismatch`, because the claim was declined rather than disputed

#### Scenario: A resolve Vaquill did not charge for bills nothing

- **WHEN** a `#resolve` answer carries `creditsConsumed: 0`, or none
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: An empty batch is refused before the wire

- **WHEN** `#sections` runs with `actIds: []` or `#resolve` with
  `citations: []`
- **THEN** the run fails INVALID_INPUT

#### Scenario: The resolve cap is the RAW list, not the unique count

- **WHEN** `#resolve` runs with 60 copies of one citation
- **THEN** it is accepted and estimated at one citation, because the
  vendor collapses duplicates BEFORE applying its 50-distinct cap
- **AND** the mirror bounds the array at 500, the vendor's raw ceiling; the
  50-distinct cap is left to Vaquill's 422, since a cross-field count does
  not survive the compile to JSON Schema

### Requirement: Search prices the ranked page and its inline bodies apart

`vaquill#us/statutes/search` SHALL declare a COMPOSITE of a metered `call`
component at 2 credits per page that holds at least one hit and a metered
`body` component at 2 credits per hit that returns full text under
`includeBody`. `#section/{act_id}` SHALL likewise add a 1-credit `body`
line under `include=body`.

#### Scenario: A plain page derives the search line only

- **WHEN** `#search` runs without `includeBody` and returns rows
- **THEN** evidence is `{call: 1}` and the derived fold is 2

#### Scenario: Inline bodies derive at the body price

- **WHEN** `#search` runs with `includeBody` and two hits return text
- **THEN** evidence is `{body: 2, call: 1}` and the derived fold is 6

#### Scenario: The estimate promises against the caller's own ceiling

- **WHEN** `#search` is estimated with `limit: 10` and `includeBody`
- **THEN** the promise is 22 credits, and a page that returns fewer bodies
  derives below it

#### Scenario: Paging depth is bounded

- **WHEN** `#search` runs with `limit` above 50
- **THEN** the run fails INVALID_INPUT, and `limit: 50` is accepted

### Requirement: Coverage is free

`vaquill#us/statutes/coverage` SHALL declare the FREE model, and take only
an optional `state` and `include` list.

#### Scenario: The meter one level down is stripped too

- **WHEN** `#coverage` returns its matrix with `meta.creditsConsumed: 0`
- **THEN** usage is `{credits: {}, evidence: {}}` and the receipt is absent
  from `meta`

### Requirement: Every endpoint stays on the documented base url

Every compiled url SHALL begin
`https://api.vaquill.ai/api/v1/us/statutes/`.

#### Scenario: The compiled bundle does not drift off the surface

- **WHEN** the compiled bundle is inspected
- **THEN** all thirteen vaquill statute urls satisfy that prefix
