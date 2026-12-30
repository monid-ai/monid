# Proposal: add-connector-korzy

## Why

Agents working on US real estate, site selection, energy, infrastructure,
environmental due diligence, or logistics often lack a single structured lookup
for what is at and near a US address or coordinate. They end up stitching
together geocoders, county parcel sites, flood maps, utility maps, and
infrastructure registries by hand.

Korzy provides that single lookup over HTTPS: 48 structured United States
datasets organized around a point — layers containing the point (or overlapping
its tax parcel, with acreage overlap) under `at`, and nearest features within a
radius under `near` — plus batch lookups (up to 25 locations), full feature
retrieval with WGS 84 GeoJSON geometry by ID, and a free catalog endpoint
describing every layer, relation, radius limit, field, coverage class, and live
data date.

Mechanically it fits Monid cleanly: one base URL (`https://api.korzy.co`),
standard Bearer auth (`Authorization: Bearer <key>`), four synchronous JSON
endpoints, and a root-level `credits: { charged, refunded }` receipt on every
2xx response. No engine, schema, or compiler change is required.

## What Changes

- **`connectors/korzy/`**: 4 synchronous endpoints against
  `https://api.korzy.co` with Bearer auth, one credit pool (`Korzy credits`),
  and a provider-level `usage.consolidate` that plucks top-level `$.credits`
  out of the payload and claims net credits (`charged - refunded`).
  - `GET /v1/layers` (`korzy#v1/layers`): `FREE` catalog discovery.
  - `POST /v1/lookup` (`korzy#v1/lookup`): `COMPOSITE` (base 1 flat credit +
    1 credit per non-refunded `at`/`near` layer excluding free `parcel` +
    2 credits for `parcel.include: ["terrain"]`).
  - `POST /v1/batch` (`korzy#v1/batch`): `COMPOSITE` (all `PER_UNIT` — 1 per
    succeeded item, 1 per non-refunded layer, 2 per terrain — so a 200 batch
    whose items all fail settles cleanly at zero credits).
  - `GET /v1/records/{id}` (`korzy#v1/records/{id}`): flat `PER_CALL` (1
    credit). Path placeholder `{id}` is URL-encoded automatically on the wire
    (colon in `<layer>:<record id>`).
- **`connectors/categories.ts`**: add the `real-estate` leaf category (paired
  with existing `government-data`, matching the hosted Data group).
- **Net credit settlement & refunds**: Korzy returns gross `charged` and
  partial `refunded` (`not_covered`/`unavailable` layers, unanswered
  `parcel.terrain`, and failed batch items), while `unknown` coverage on
  partial/state-only layers is charged. `usage.evidence` mirrors those exact
  rules so the derived fold agrees with `charged - refunded` with zero
  `usage.mismatch.derived`.
- **14 recorded fixtures** under `connectors/korzy/fixtures/` covering happy
  paths, partial refunds, full-batch failure (net zero), `unknown` coverage,
  404 errors, and 401 errors, plus replay and live tests.

## Capabilities

- `korzy-connector`.

## Non-goals

- **`parcel.fields: ["owner"]` is omitted**: owner fields are opt-in per
  organization and return HTTP 403 (`owner_data_unavailable`) otherwise, so
  `"owner"` is intentionally excluded from `PARCEL_FIELD_GROUPS`.
- **`POST /v1/ask` and `POST /v1/ask/stream` are omitted**: Ask carries tight
  per-organization rate/daily caps (6/min, 200/day) and SSE streaming; it can
  be added in a follow-up once shared-key quotas are configured.
- **`POST /v1/support` is omitted**: it opens customer support tickets rather
  than serving data.
- No dollar conversion in the doc. The pool is Korzy credits; the `$/credit`
  rate stays on the hosted broker card.

## Impact

New connector tree under `connectors/korzy/`, one leaf added to
`connectors/categories.ts` (`real-estate`), and four endpoint IDs added to
`connectors/ids.lock.json`. No engine, ABI, or compiler changes;
`deno task version:check` is clean.
