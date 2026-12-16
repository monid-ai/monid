# Proposal: add-apify-fabrikit-actors

## Why

Monid's apify connector has no Latin American sources: nothing for Mercado
Libre, Portal Inmobiliario or Farmatodo, and no sports-results or
crowdfunding actor. `fabrikit` (Chile) publishes pay-per-event Apify Store
actors for those markets. This change ports the six of them that already
bill real Store users: Chilean, Argentine and Mexican real estate,
Mercado Libre vehicle listings in five countries, Farmatodo pharmacy
prices (Colombia, Venezuela), Kickstarter projects and Flashscore
fixtures, results and odds.

Every actor is `PAY_PER_EVENT` with a published card, so each one is pure
endpoint data under the existing provider lifecycle. No schema, compiler,
engine or drift-suite change is needed.

## What Changes

- **6 endpoints under `connectors/apify/endpoints/`**, ids
  `apify#fabrikit/<slug>` (the Store slug, already lowercase), in new
  platform groups `farmatodo`, `portal-inmobiliario`, `mercadolibre`,
  `kickstarter` and `flashscore`.
- **Whole published card (D29)** on every doc, read from the public
  `GET /v2/acts/fabrikit~<name>` `pricingInfos` on 2026-12-16: the
  platform's `apify-actor-start` as a flat line plus every actor event.
  Amounts are the Business-tier (GOLD) price where the card is tiered and
  the flat `eventPriceUsd` where it is not.

  | Doc | Flat | Metered (GOLD) |
  | --- | --- | --- |
  | farmatodo-scraper | actor_start 0.00005 | product_result 0.003 |
  | portal-inmobiliario-scraper | actor_start 0.00005 | property_result 0.0027, property_details 0.0063 |
  | mercadolibre-inmuebles-scraper | actor_start 0.00005 | property_result 0.0026, property_details 0.0015 |
  | mercadolibre-autos-scraper | actor_start 0.00005 | vehicle_result 0.003, vehicle_details 0.002 |
  | kickstarter-scraper | actor_start 0.00005 | project_result 0.0007 |
  | flashscore-scraper | actor_start 0.00005 | match_result 0.00065, match_odds 0.0015 |

  None of these cards publishes `apify-default-dataset-item`, so there is
  no per-row platform line to model.
- **Scaffolded mirrors.** `schema/inputs.ts` and `schema/output.ts` are
  the scaffold's output (`deno task apify:scaffold`, metadata GETs only,
  no actor runs), with identifier keys unquoted. Curated only where the
  scaffold emits `z.array(z.any())` for an unpublished item type:
  `stringList` fields become `z.array(z.string())`, Kickstarter's
  `categoryIds` becomes `z.array(z.number().int())`, and the Mercado
  Libre request-list `startUrls` keep `z.any()` items (`{url}` objects or
  plain strings, both accepted).
- **Two billing archetypes, both deduced from the binding (D25):**
  - per-result cards (farmatodo, kickstarter): `maxItems` is the run's
    total cap and carries the actor's verified published default (50);
    the provider's generic evidence counts rows.
  - per-result cards with an input-switched add-on (portal,
    ML inmuebles, ML autos: `fetchDetails`; flashscore: `includeOdds`):
    the switch carries the actor's published default (portal `true`,
    the others `false`); the estimate promises the add-on at `maxItems`
    only when it is on; the evidence counts the add-on on rows that carry
    the detail-only fields (or, for odds, the odds fields), so a detail
    page that failed and was not charged is not billed either.
- **Five category leaves**: `real-estate`, `vehicles`, `sports`,
  `mercadolibre`, `farmatodo`. Kickstarter uses the existing
  `funding-data` leaf.
- `test-inputs.json` rows, `CHAIN_COUNTS` rows for the add-on docs,
  estimate spot checks per archetype and per gated line, and
  `ids.lock.json` (+6, nothing else).

## Decisions

- **Add-on evidence reads detail-only fields.** The actors charge
  `property-details` / `vehicle-details` once per row whose detail page
  was read successfully, and `match-odds` once per row whose odds came
  back non-empty. A failed detail fetch keeps the card row and is not
  charged. Card rows always carry `description: null` and
  `attributes: null` (plus `latitude: null` / `publishedAt: null` for
  real estate and `photos: null` for vehicles); the detail fetch fills
  them. A detailed row where the page had none of those fields would be
  under-billed: the same documented residual class as the provider's
  lagging-total posture (`provider.ts`), never an over-bill.
- **Run budget.** Every actor publishes `defaultRunOptions.timeoutSecs`
  3600, so the docs raise `timeouts.runMs` to 3,600,000 like
  `workday-careers-api` and `apple-app-store-reviews-api`. Each actor
  stops itself cleanly before its timeout and keeps what it has.
- **`apify-actor-start` is flat.** It prices one event per GB of run
  memory; every actor's default memory is 0.5 or 1 GB, so a default run
  is charged one event. The pin is that one event.

## Capabilities

- `apify-connector`.

## Non-goals

- The rest of the fabrikit catalog. Later tranches can follow the same
  bar: actors with paying users and no Monid equivalent.
- No `usage.consolidate`: the apify provider settles on the declared card
  (owner decision 2026-09-17).
- No live tests and no new fixtures: the provider's shared chains serve
  every new doc.

## Impact

New endpoint trees, five category leaves, test rows. No engine,
`shared/`, `config.yml`, drift-suite or `ENGINE_VERSION` change.
