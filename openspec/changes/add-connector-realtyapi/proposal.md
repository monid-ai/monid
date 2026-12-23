# Proposal: add-connector-realtyapi

## Why

[RealtyAPI](https://www.realtyapi.io) serves live real estate data read
from the listing sites themselves, one host per site
(`https://<site>.realtyapi.io`) under one `x-realtyapi-key`. Submitted by
the vendor. The catalog's Real Estate shelf has Zillow, Homes.com and
LoopNet; this adds **Realtor.com** and **Redfin** (neither is in the
catalog today), Redfin's monthly **housing market trends** per ZIP, city
or county, and a second Zillow source with full home records, price
history and place suggestions.

## What Changes

- **connectors/realtyapi** — provider (`presets.auth.header
  ("x-realtyapi-key")`, NO provider baseUrl: each endpoint carries its
  site's host, the tinyfish shape) + 15 synchronous GET endpoints:
  - Zillow (7): `zillow/pro/byaddress`, `zillow/pro/byzpid`,
    `zillow/byaddress`, `zillow/search/byaddress`,
    `zillow/search/bycoordinates`, `zillow/pricehistory`,
    `zillow/autocomplete`;
  - Realtor.com (4): `realtor/details/byid`, `realtor/details/byaddress`,
    `realtor/search/bylocation`, `realtor/search/bycoordinates`;
  - Redfin (4): `redfin/detailsbyaddress`, `redfin/detailsbyid`,
    `redfin/search/bycoordinates`, `redfin/housingmarkettrends`.
  The three hosts share native paths (`/search/bycoordinates`), so every
  endpoint declares its identity as `/<site>/<native path>` (D22);
  Redfin's `/housingMarketTrends` is declared lowercase.
- **Billing** — one `default` pool, "RealtyAPI request credits"; a
  provider-level PER_UNIT·RESULT model of 1 credit, a one-call estimate,
  and ONE generic evidence fn every doc inherits. RealtyAPI answers HTTP
  200 for hits and misses alike and takes its credit at the key check,
  so it charges misses; Monid does not pass that on (the search1api /
  litescrape posture). The evidence records 0 for a coded failure
  (`message` starting `4xx`/`5xx`/`Error`, or a Redfin `status` of
  `error`/`4xx`) and otherwise 1 only when the body carries its
  endpoint's result (`searchResults`, `priceHistory`, `results`,
  `sections` non-empty; `propertyDetails.zpid` / `PropertyZPID`
  non-null; `detail` / `details.aboveTheFold` non-empty). No
  `consolidate` (no response carries a meter).
- **Errors** — non-2xx is only the key check (401 `{error}`; Zillow 402
  `{error}`); a provider-level `output.fromError` reads `error`, then
  `message`.
- **Category** — new leaf `real-estate` in `connectors/categories.ts`.
- **Fixtures** — synthetic happy and miss chains per endpoint (exact wire
  URLs), a coded upstream failure, and two key-check failures; shapes from
  the vendor's handler code. To be replaced by `deno task record` runs.
- **connectors/ids.lock.json** — the 15 ids.

## Non-goals

- RealtyAPI's other sites (Homes.com, Apartments.com, Rightmove, Zoopla,
  Idealista, Realestate.com.au, Domain and 20+ more) — follow-up PRs, by
  demand.
- Agent, owner and other people-data endpoints.
- Polygon, MLS-number and URL-based searches (the same verbs with another
  locator).

## Impact

New connector tree, one category leaf, lock entries. No schema, engine or
compiler change; version stays.
