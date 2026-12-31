# Proposal: add-connector-feedrows

## Why

[FeedRows](https://feedrows.com) returns public web data as JSON behind one
key. Submitted by the vendor. This change adds eight of its endpoints, chosen
for what the catalog covers thinly today: keyword search over public Facebook
posts and over Pages, the Meta Ad Library, Google's Ads Transparency Center by
website or advertiser, Naukri (India) and Indeed job search, Instagram reels by
topic, and Amazon's ranked lists.

## What Changes

- **connectors/feedrows**: provider (`presets.auth.header("x-api-key")` on
  `https://feedrows.com/api/v1`) and eight synchronous GETs on the vendor's own
  paths: `facebook/post-search`, `facebook/page-search`, `facebook/ads`,
  `adlibrary/google/ads`, `jobs/naukri/search`, `jobs/indeed/search`,
  `instagram/reels-search`, `amazon/bestsellers`.
- **Usage**: one `default` pool in FeedRows credits. The vendor's receipt,
  `meta.credits_charged`, is both evidence and claim (a leaf `PER_UNIT` in
  `CREDIT`), so a page without rows settles zero. The estimate is one credit.
  `credits_charged` and `credits_left` leave the output.
- **Errors**: `{code, message, retryable}`. Codes about the key that Monid
  holds, and unknown ones, become a neutral `provider_unavailable`.
- **Fixtures**: synthetic only. They keep the shape of answers read on
  2026-12-30; every value is a placeholder.
- **ids.lock.json**: the eight new ids.

## Capabilities

- `feedrows-connector`.

## Non-goals

- The rest of the FeedRows API (https://feedrows.com/openapi.json). Any of it
  can follow with the same provider file.
- A price: the credit is the vendor's unit, the card stays Monid's.

## Impact

New connector tree only. No schema, engine or compiler change.
