# Tasks: add-apify-fabrikit-actors

## 1. Select and drill the actors

- [x] 1.1 Pull each actor's public detail (`GET /v2/acts/fabrikit~<name>`,
      no token, 2026-12-16): users, runs, `pricingInfos`,
      `defaultRunOptions`; confirm every actor is `PAY_PER_EVENT` and pick
      the effective card (latest `startedAt <= now`)
- [x] 1.2 Keep the six that bill real Store users and have no Monid
      equivalent
- [x] 1.3 Read each actor's source for its charge sites, cap semantics
      (`maxItems` is the run's total cap) and the add-on rules (detail
      pages and odds are charged only on success)

## 2. Schemas

- [x] 2.1 Scaffold `schema/inputs.ts` + `schema/output.ts` for all six
      (`deno task apify:scaffold`, metadata GETs only); unquote identifier
      keys
- [x] 2.2 Curate the fields the scaffold emits as `z.any()`

## 3. Endpoints (6)

- [x] 3.1 Per-result: farmatodo-scraper, kickstarter-scraper
- [x] 3.2 Input-gated add-on: portal-inmobiliario-scraper
      (`fetchDetails`, default on), mercadolibre-inmuebles-scraper and
      mercadolibre-autos-scraper (`fetchDetails`, default off),
      flashscore-scraper (`includeOdds`, default off)

## 4. Wiring + tests

- [x] 4.1 `connectors/categories.ts`: real-estate, vehicles, sports,
      mercadolibre, farmatodo
- [x] 4.2 `test-inputs.json` rows (public inputs only); `CHAIN_COUNTS`
      rows for the add-on docs; `ids.lock.json` (+6, nothing else)
- [x] 4.3 Estimate spot checks per archetype and per gated line, and a
      settle check that card-only rows do not bill details
- [x] 4.4 Offline pricing check of all six pins against the public
      `pricingInfo` with the drift suite's own `checkPricing`
- [x] 4.5 Verify: fmt · lint · check · ids:check · version:check · test

## 5. Follow-ups

- [ ] 5.1 Further fabrikit tranches (same bar: paying users, no Monid
      equivalent)
