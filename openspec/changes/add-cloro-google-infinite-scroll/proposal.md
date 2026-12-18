# Proposal: add-cloro-google-infinite-scroll

## Why

Since 2026-12-16, Google asks logged-out visitors to sign in on result
pages 4 and later, on desktop and on phones. cloro now answers a Google
Search request that reaches past result 30 with a 400. cloro added
`infiniteScroll`: on a phone (`device` `mobile`, `ios` or `android`), it
loads pages 2 to `pages` below page 1, as Google's phone page does when you
press "More search results", and returns them as one page. This is the only
way to get results past page 3. Docs:
https://cloro.com/docs/api-reference/endpoint/monitor-google#results-past-page-3

## What Changes

- **connectors/cloro/endpoints/google/schema/inputs.ts**: add the optional
  boolean `infiniteScroll`. The `pages` and `url` descriptions say that
  without it a request can reach result 30 at most, and that with it `pages`
  goes up to 10 and a `url` with `start` above 0 returns a 400. The mirror
  does not encode these cross-field rules, as for the other shapes: cloro
  answers a wrong combination with a 400, which settles at zero.
- **connectors/cloro/endpoints/google/endpoint.ts**: the description says up
  to 3 pages, or up to 10 on a phone with `infiniteScroll`.
- **Tests**: the `num=250` url card now runs on a phone with
  `infiniteScroll`. A new card checks that 10 pages with `infiniteScroll`
  cost the same as 10 pages (23).

## Impact

- New optional input field on `cloro#monitor/google`. Additive.
- The rate card does not change: `infiniteScroll` costs the same as the same
  number of pages.
- No engine, schema or compiler change.
