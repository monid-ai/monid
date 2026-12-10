# Proposal: add-connector-upload-post

## Why

The social leaves in the catalog (`instagram`, `tiktok`, `linkedin`,
`twitter`, `facebook`, `reddit`, ...) READ public data. Upload-Post
(upload-post.com) is a social media publishing API: one call publishes a
video, a photo carousel or a text post to TikTok, Instagram, YouTube,
LinkedIn, Facebook, X, Threads, Pinterest, Reddit, Bluesky and Google
Business from accounts the owner connected. Authored by the Upload-Post team
against its public docs (https://docs.upload-post.com).

## What Changes

- **connectors/upload-post**: 8 endpoints + 1 resource on
  `https://api.upload-post.com`, `Authorization: Apikey <key>` (inline
  inject: no preset speaks the `Apikey` scheme), one pool `default`
  (US dollars).
  - **The profile is the owned resource** (`upload-post/profile`, free, $0
    monthly clock). Upload-Post already scopes publishing to a profile: social
    accounts connect INTO a profile and every publish names the profile it
    posts through (`user`). The key is ONE pooled Monid account, so every
    account- and post-scoped endpoint USES a profile, and a foreign profile is
    the pre-gate 404. A publish can therefore only reach accounts connected to
    a profile the workspace owns.
  - **Posts carry their profile.** `/create-post` sends
    `X-External-Id: monid:<profile>`, which Upload-Post echoes on every status
    read. `/get-status` answers 404 for a post with another tag (or none);
    `/cancel-post` reads the scheduled job first and refuses one on another
    profile before the `DELETE`.
  - **`options` cannot change who the post is about.** Network-specific
    fields pass through, but the fields the connector sets (`user`,
    `profile`, `username`, `platform`, media, `external_id`, `request_id`,
    `async_upload`, ...) are
    refused with a 400 before any upstream call.
  - **The human step is explicit.** `/connect-account` returns Upload-Post's
    48-hour connect link (no signup for the owner) and `/list-accounts` shows
    when the accounts landed, with a `reauthRequired` flag per account.
  - **Publishing returns at once.** Immediate posts go out with
    `async_upload` and answer with a `requestId`; scheduled posts answer with a
    `jobId`. `/get-status` reads each network's result and public post url.
  - **Billing:** `/create-post` is flat PER_CALL ($0.01 per post, however
    many networks it targets). Every other endpoint is FREE. The rate comes
    from Upload-Post's public pricing: paid plans have unlimited posts and are
    sized by profiles (Business: $438/month for 225 profiles, then $1 per extra
    profile per month), so the pooled account's real cost is about $1 per
    workspace profile per month, which $0.01 covers at ~100 posts a month.
    Monid is free to set its own rate; the free plan (10 uploads a month, no
    card) is enough to evaluate the connector.
  - **No pooled data leaks:** `/list-profiles` is served from the ownership
    window, every success output is an allowlist projection, and `fromError`
    keeps only `message` and `error_code`.
  - **Release** deletes the profile, and its social connections with it.
- **connectors/categories.ts**: new leaf `social-publishing` (the same leaf,
  same text, as the open Zernio PR #249, so either can land first).
- **connectors/ids.lock.json**: the 8 endpoint ids and the resource id.
  (Unrelated drift already on `main` for bytedance, fundable, hunterio and
  suzanne is left untouched.)

## Impact

- No engine, schema or doc-format change; no version bump.
- Fixtures are SYNTHETIC, shaped on the public docs. The flow was also run
  live through `deno task engine:run` against Upload-Post's staging API
  (create profile, connect link, list accounts, foreign-profile refusal, a
  scheduled post read back and cancelled, profile verify / release /
  verify), and every probe was cancelled or deleted afterwards.
