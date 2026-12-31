# Proposal: update-connector-unlimitedscrapers

## Why

UnlimitedScrapers changed its billing after the connector was added, and the
connector still states the old rules:

- **A lookup that finds nothing is charged.** Since 2026-12-26 a missing,
  deleted, private or hidden target answers HTTP 200 with `ok: true`, `data`
  null or `[]`, a `message` and a flag such as `account_deactivated`. The
  vendor bills it like any other call and asks callers not to retry it
  (https://unlimitedscrapers.com/docs.md, read 2026-12-30; four live answers,
  2026-12-27). The connector says these are free 404s and 403s.
- **The price is set per endpoint**, from $0.000135 to $0.000725 per call.
  The connector settles a flat $0.0005 on all fifteen.
- **The envelope carries `cost_usd`**, what the vendor charged the operator.
  The connector strips the older `credits_used`, not this one.
- **`count` on video search is ignored**: TikTok sets the page size, about
  10. The connector says "default 30".

Replaying the four live answers through the connector before this change
settled each at $0.0005 and returned `cost_usd` to the caller.

## What Changes

- **Price**: the provider's PER_CALL model is the vendor's base rate,
  $0.000135 (ten endpoints). Five endpoints declare their own: `search-keyword`
  $0.00027, `comments` $0.000395, `search-users` and `hashtag` $0.0005,
  `hashtags` $0.000725.
- **Text**: the provider notes, the `hashtag` parameter and ten endpoints say
  that a lookup that finds nothing is billed, and name the flag it carries.
- **Output**: `cost_usd` leaves the output with `credits_used` and
  `credits_remaining`. It is not claimed: what the operator pays the vendor
  is not what the listing charges.
- **`count` on `search-keyword`**: the text says it is ignored. The
  parameter stays, 1-50: the schema mirrors the vendor's, which answers 400
  outside that range.
- **Fixtures**: the four live answers replace the synthetic 404 and 403 in
  the endpoint tests.

## Impact

- Errors do not change: every non-2xx is still free, a 403
  `following_hidden` / `followers_hidden` or a 404 included.
- No input is added, removed or tightened. Endpoint ids do not change.
- Seven flags come from the vendor's docs only, not from a live answer:
  `followers_hidden`, `account_private`, `account_suspended`, `posts_hidden`,
  `post_deleted`, `post_unavailable`, `comment_deleted`. They appear in text
  only; no code reads them.
- No published catalog release contains this connector yet
  (`catalog-v0.0.5` predates it).
