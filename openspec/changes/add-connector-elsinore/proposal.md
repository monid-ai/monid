# Proposal: add-connector-elsinore

## Why

[Elsinore](https://elsinore.app) records timestamped storefront changes for
tracked public US TikTok Shop stores: price moves (with list price and
discount on both sides), promotion-badge swaps, new listings, delistings and
relistings, and jumps in the public units-sold counter, detected at a daily
check. Its read API is public, keyless and free, so the whole surface ports
as five synchronous GETs with no new engine capability.

## What Changes

- **connectors/elsinore** — provider on `https://api.elsinore.app/v1`, an
  empty credential shape (`z.object({})`) with a pass-through `auth.inject`
  (the API takes no key), and a provider-level `FREE` usage model + 5
  endpoints: `elsinore#stores`, `elsinore#resolve`, `elsinore#events`,
  `elsinore#stores/{seller_id}/events`,
  `elsinore#stores/{seller_id}/products`.
- **Shared schema** — `schema/common.ts` holds the seller id, `limit`,
  `before` and the event shape shared by the two event feeds.
- **Provider-level fixture chains** — one captured happy path per endpoint,
  the captured 400 for a blank `#resolve` input, and synthetic non-2xx
  chains for the other four endpoints; `{{request.url}}` bindings where the
  endpoint has no path parameter.
- **openspec/changes/add-connector-elsinore** — this proposal; no
  `design.md` (no schema/engine contract change, no new Units).

## Capabilities

- `elsinore-connector`.

## Non-goals

- Signed-in `/v1/me/*` paths (per-account watch lists, alerts, longer
  history) — they need an account session, not a public read.
- Per-product price history (`/v1/products/{id}/history`).

## Impact

New connector tree only; no schema/engine/compiler changes — version
stays.
