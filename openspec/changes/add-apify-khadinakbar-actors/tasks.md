# Tasks: add-apify-khadinakbar-actors

## 1. Select the actors

- [x] 1.1 List platforms with no Monid apify endpoint, plus the broken
      reddit (404) and x (410 Gone) endpoints
- [x] 1.2 Pick 25 `khadinakbar` Store actors covering them; confirm every
      actor is `PAY_PER_EVENT` with a GOLD tier

## 2. Schemas

- [x] 2.1 `schema/inputs.ts` from each actor's published input schema
- [x] 2.2 Bound every cost knob (`.min()`/`.max()`/default) at the binding

## 3. Endpoints (25)

- [x] 3.1 Commerce: aliexpress-all-in-one, amazon-bestsellers, etsy-all-in-one,
      myntra-product, walmart-reviews, tiktok-shop-creators
- [x] 3.2 Social: instagram-highlights, tiktok-trending-hashtags,
      tiktok-trending-videos, tiktok-ads, pinterest-profile,
      search-bluesky-posts, vk-groups, telegram-channel, telegram-keyword-search
- [x] 3.3 Replacements: reddit-posts-comments, x-twitter-search
- [x] 3.4 Research and trade: google-patents, uspto-trademark-batch-search,
      importyeti, github-deep, cargurus
- [x] 3.5 Jobs: foundit-jobs, monster-jobs, visa-sponsored-jobs

## 4. Wiring + tests

- [x] 4.1 `connectors/categories.ts`: 12 leaves
- [x] 4.2 `test-inputs.json` rows (public inputs only); `CHAIN_COUNTS` rows
      for the multi-metered docs; `ids.lock.json` (+25, nothing else)
- [x] 4.3 Estimate spot checks in `lifecycle.test.ts`
- [ ] 4.4 Verify: fmt · lint · check · ids:check · test · diff --check

## 5. Follow-ups

- [ ] 5.1 Model the 2027-01-11 reddit-posts-comments card once it is in force
- [ ] 5.2 Maintainers decide whether to retire the 404 / 410 endpoints
