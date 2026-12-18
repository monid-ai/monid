# Add the ntriqpro Maigret Actor to Apify

## Why

The Sherlock binding checks a few dozen chosen sites. Maigret searches the
top-ranked part of a larger site list (up to 500 sites) for the same handle,
so a caller who owns or manages a public handle can widen the check without
combining requests. The publisher is `ntriqpro`. Its
[public Actor record](https://api.apify.com/v2/acts/ntriqpro~maigret-actor)
showed 3 Store reviews and 119 users in the previous 30 days on 2026-12-18,
meeting the selection bar used in [PR #64](https://github.com/monid-ai/monid/pull/64).

## What changes

- Add `apify#ntriqpro/maigret-actor` using the existing Apify lifecycle.
- Accept up to five handles and `topSites` from 1 to 500 (default 100).
  Profile-detail extraction and the identity summary are pinned off, and the
  watch, category, tag and site-name inputs are not exposed.
- Model the three lines of the effective event card (`run-started`,
  `profile-found`, `username-checked`) and derive usage from the delivered rows.
  The worst case is 2,506 events (5 x 500 matches + 5 searches + the run fee),
  about 26.13 USD at GOLD rates.
- Treat `run-started` as a flat once-per-run line in the drift suite's
  shape check, as it is for `start`-family events.

## Release consideration

The Actor lists an `identity-summary` event as pending registration. It is
not on the effective card yet and `identitySummary` is pinned to `false`, so
it is unreachable. Recheck the card before merging; if the event is published,
add it to the D29 exclusions with that reason.
