# Proposal: add-connector-xdataapi

## Why

xdataapi.io sells read-only public X (Twitter) data as synchronous JSON.
The catalog reaches X today through Apify actors, which are asynchronous
runs. This connector adds direct reads: one GET or POST, one answer.

## What Changes

- **connectors/xdataapi**: provider (`presets.auth.header("x-api-key")` on
  `https://api.xdataapi.io/v1`, 60 s timeouts) and 19 endpoints, all in
  the existing `twitter` category:
  - tweets: `tweets/search`, `tweets/{id}`, `tweets/batch`,
    `tweets/{id}/thread`, `tweets/{id}/replies`, `tweets/{id}/quotes`,
    `tweets/{id}/retweeters`
  - users: `users/{handle}`, `users/id/{id}`, `users/batch`,
    `users/typeahead`, `users/{user}/tweets`, `users/tweets/batch`,
    `users/{user}/mentions`, `users/{user}/followers`,
    `users/{user}/followers/ids`, `users/{user}/following`
  - lists: `lists/{id}/tweets`, `lists/{id}/members`
- **Billing**: one pool, `default` ("xdataapi.io credits"). Every endpoint
  is a PER_UNIT leaf at the published rate
  (https://xdataapi.io/docs/credits, read 2026-12-29). The provider's
  `consolidate` claims the vendor's `credits_charged` and removes it with
  `balance_remaining`, the operator's account balance.
- **Cached items** cost half at the vendor. The claim carries that, so the
  derived fold is higher and `usage.mismatch.derived` is expected on them.
- **Empty pages settle at zero.** The vendor charges 1 credit for an empty
  search, mentions or quotes call above 100 of them in 24 hours for one
  vendor account. That count depends on every caller of the key, so it is
  not passed on (the search1api and perplexity posture).
- **Errors**: `{message, error_code, reason?, raw}`. A code about the
  operator's account (key, balance) becomes `provider_unavailable`.
- **connectors/ids.lock.json**: the 19 ids.

## Capabilities

- `xdataapi-connector`.

## Non-goals

- `fresh`: it skips the vendor's cache and doubles the price of an item
  that has a cached copy. Whether a copy exists is not known before the
  call, so an estimate would be wrong. Every item has `collected_at`.
- Account, billing and feedback endpoints: they act on the operator's
  vendor account.
- The GET forms of the three batch endpoints: the same read as the POST.

## Impact

New connector tree. No schema, engine or compiler change, no new Unit, no
new category leaf. No `design.md`.
