# Design: add-apify-khadinakbar-actors

Decision record for the khadinakbar tranche. Precedent: the apify connector
(`connectors/apify/provider.ts`), `add-apify-johnvc-actors` and merged PR
#64. Everything not named here follows the existing apify docs.

## D1 — Pin the whole card at GOLD

Each doc models every event published in the actor's latest effective
`pricingInfo` entry, at the GOLD tier price (flat price where the card has
no tiers). Each line carries `// vendor charge event: "<eventName>"` and
the model carries `// pricingInfo <YYYY-MM-DD> GOLD tier`. Component ids
come from the provider's normalization (`apify-` prefix stripped, kebab to
snake), so `actor-start` and `start` both settle as `actor_start`.

## D2 — Start events are flat, everything else is per result

`start` / `actor-start` are `PER_CALL` at 1. Every other event is
`PER_UNIT` with `Unit.RESULT`. Single-metered cards keep the provider's
default evidence (dataset item count on the one metered line).

## D3 — Multi-metered cards declare estimate and evidence

A COMPOSITE with two or more `PER_UNIT` lines declares `usage.estimate`
and `usage.evidence` (compiler rule). Estimates are deduced from the
bounded knobs; evidence reads the rows (or the input switches, where the
actor charges per requested item) so add-on lines count only when the
input turns them on.

## D4 — Bounded knobs, add-ons off by default

Every knob that scales cost is floored at 1, capped at the actor's
published maximum (or a lower connector cap) and defaulted. Modes the
actor documents as `0 = unlimited` are floored at 1. Paid add-ons (deep
dives, details, contact lookups, AI scoring) default to off, and
`amazon-bestsellers-scraper` `trackChanges` defaults to false so a plain
call never bills change-tracking rows.

## D5 — Replacements sit beside broken endpoints

`reddit-posts-comments-scraper` and `x-twitter-search-scraper` are added
next to `crawlerbros/reddit-comment-scraper` (404) and
`kaitoeasyapi/premium-x-follower-scraper-following-data` (410 Gone). No
existing endpoint is deleted; removal is left to maintainers.

## D6 — Scheduled card changes are not modeled

Where a card has a future-dated entry (reddit-posts-comments-scraper,
2027-01-11, adds two AI events), the doc pins the entry in force today.
The drift suite's scheduled-pin reconciliation reports the gap when the
new entry takes effect.
