# Add the ntriqpro Sherlock Actor to Apify

## Why

A caller who owns or manages a public handle can check where it is in use
without combining requests to several profile sites. The publisher is
`ntriqpro`. Its [public Actor record](https://api.apify.com/v2/acts/ntriqpro~sherlock-username-osint)
showed 1 Store review and 63 users in the previous 30 days on 2026-12-18,
meeting the selection bar used in [PR #64](https://github.com/monid-ai/monid/pull/64).

## What changes

- Add `apify#ntriqpro/sherlock-username-osint` using the existing Apify lifecycle.
- Accept up to five handles and up to 50 sites chosen from the 413 non-adult
  sites of the Sherlock 0.16.2 list. With no choice, the 25 highest-ranked
  sites of the Actor's own shortlist are checked. The request is restricted
  to public profiles. The caller can select sites by name but cannot supply
  arbitrary destinations or enable enrichment or watch mode. The 50-site cap
  is the Actor's own limit on its site filter, so the worst case is bounded
  at 255 events (5 handles x 50 matches + 5 scans), about 3.3 USD at GOLD rates.
- Describe dataset rows from existing Actor results and notices. Model each
  line of the effective Apify event card and derive usage from the delivered rows.

## Release consideration

Apify schedules an additional `identity-report` event at 2026-12-26 04:25 UTC.
The binding pins `identityReport` to `false`, and the drift suite records
this unreachable event in its D29 exclusions. The two public lookup
rates are the same on both cards.
