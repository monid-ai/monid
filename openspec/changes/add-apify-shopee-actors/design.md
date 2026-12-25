# Design: add-apify-shopee-actors

Decision record for the four Shopee docs. Precedent: the apify connector
itself (`connectors/apify/provider.ts`, the D24–D29 cards of
add-async-run-protocol) and `add-apify-johnvc-actors` (the first
third-party tranche). Everything not stated below follows those docs to the
letter; each entry here names a judgement the existing record does not
settle.

## D1 — Rates are pinned from the public `pricingInfo`, not a private survey

Issue #140 asks the maintainers to assign a "Business-tier per-result rate"
from an internal survey, as if the price were unobservable. It is observable:
`GET /v2/acts/{owner~name}` is token-free and returns the whole `pricingInfos`
history, including the `GOLD` tiered price the Business plan pays. All four
cards were read there on 2026-12-15 and each pin equals the effective GOLD
price (`selectPricing`'s latest `startedAt <= now`) — the same amounts and the
same source the drift suite compares against. Two consequences worth naming:

- `gio21/shopee-scraper` was repriced down to a FLAT $0.005 per product on
  2026-11-20 ("$5 per 1,000 products on every plan"); its earlier tiered
  $0.005 GOLD entry is history, not the live price, so the flat event price
  is what the pin must equal.
- `xtracto/shopee-scraper`'s `apify-default-dataset-item` is tiered at
  $0.015 FREE → $0.005 GOLD; the GOLD figure is the pin.

## D2 — A hard product cap IS the estimate

Both catalogue-wide actors publish a total cap (`maxItems` on gio21 — "hard
cap on total items returned across all inputs combined"; `maxProducts` on
xtracto — auto-paginated to a maximum). Nothing else bounds the run, so the
cap is the promise and it is REQUIRED at the binding (D25): a caller cannot
leave an unbounded run unpriced, and relying on the actor's published default
(100 / 40) would price a hold the caller never chose. Both settle on the
delivered rows, so a short result set bills its real count.

gio21 additionally needs one of its four selectors (`location`, `keywords`,
`shopUrls`, `categoryUrls`). That is the repo's lawful "at least one of" form —
a `z.union` of `.required()` arms, which survives compilation as `anyOf`
(saperly's connection patch, contactout before it) — not a cross-field rule
relegated to `notes`, because a body with no selector is a run the actor
rejects outright.

`xtracto`'s `minPrice` / `maxPrice` carry a `.min(0)` floor in the MIRROR: a
negative amount is not a value of the actor's integer price filter, so the
floor is not our tightening (the PR #31 apollo rule).

## D3 — The detail actor's review add-on settles on `reviewsFetched`

`zen-studio/shopee-product-detail-scraper` bills `reviews` per review, but
those reviews are written to a SEPARATE `reviews` dataset (the actor's own
`storages.dataset.views.overview.description`, 2026-12-15), and this
connector's lifecycle reads only the run's DEFAULT dataset. The count is
therefore not in the payload — but each product row carries its own
`reviewsFetched` counter, which the actor documents as the per-product review
count, so evidence sums that counter across the product rows instead of
guessing a constant.

Estimate and settle are deliberately different here: the estimate promises the
requested ceiling (`startUrls` × `maxReviewsPerProduct`, the actor's published
default of 100 filling an absent knob) because nothing narrower is knowable
before the run, while the settle bills the observed count. The line stays off
entirely — absent from the evidence vector, not zeroed — when
`includeReviews` is not true (design D19: conditions are counting rules owned
by the quantity fns, never model shapes).

## D4 — `_warning` rows bill the platform line, never the actor's line

Both `zen-studio` actors push `_warning` rows for products that fail to load
(the view descriptions say so). The platform charges
`apify-default-dataset-item` for every stored row, so those rows count toward
`default_dataset_item`; the actors' own `result` / `reviews` events are
charged per product and per review, so a warning row must not land on them.
Evidence partitions the rows once by the `_warning` marker. This is the same
row-marker rule as the johnvc fleet's `error` rows (D5 of that change), with
the marker this actor chooses.

## D5 — Runs need the actors' own published run budgets

The provider's 300 s run budget is shorter than every Shopee actor's published
default: 900 s (`gio21`), 3600 s (`xtracto`, `zen-studio` detail), 7200 s
(`zen-studio` reviews). Each doc therefore overrides `timeouts.runMs` to its
actor's own published `defaultRunOptions.timeoutSecs` — the same override
`johnvc/apple-app-store-reviews-api` carries. Without it a legitimate
multi-keyword Shopee run is killed by the host mid-scrape and bills nothing.

## D6 — A per-GB start event is pinned at its published rate

`xtracto/shopee-scraper` publishes `apify-actor-start` at $0.05 with the
platform's per-GB wording and starts at 4 GB by default, so the settled start
charge is about $0.20. The drift suite pins published rates (and scales only
the `*-gb` event names it knows), so the line carries $0.05 — the same
accepted residual `johnvc/apple-app-store-reviews-api` documents for its 4 GB
run — and the endpoint's `notes` state the real order of magnitude so a caller
is not surprised. The other three actors run at 1 GB, where one start event is
the whole charge.

## D7 — The review cap is floored where the actor reads 0 as unbounded

`zen-studio/shopee-product-reviews-scraper` documents `maxReviewsPerProduct: 0`
as "as many as are available within run limits, sometimes many thousands",
which no hold can price. The binding therefore requires the knob and floors it
at 1 (the D25 rule for vendor-documented 0 = unbounded), and the estimate is
`startUrls` × the cap. Filters (`starFilter`, `contentFilter`) only reduce the
settled count, so they are documented in `notes` rather than modelled.
