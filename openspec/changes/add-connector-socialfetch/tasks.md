# Tasks: add-connector-socialfetch

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header auth,
      `https://api.socialfetch.dev`, one `default` credit pool, provider
      `consolidate` reading `meta.creditsCharged`
- [x] 1.2 `schema/common.ts`: `labels`, the Instagram `{profile}` and X
      `{handle}` path params and `by`, shared by two or more endpoints
- [x] 1.3 Endpoint defs and strict per endpoint input schemas for the
      TikTok, Instagram, YouTube and X profile and posts routes; models
      from `x-socialfetch-pricing`
- [x] 1.4 Instagram profile: COMPOSITE with estimate from `include` and
      evidence from the non null extras; `include` joined with commas
- [x] 1.5 `connectors/ids.lock.json` entries
- [x] 1.6 Provider level fixtures recorded from live Social Fetch
      responses (`deno task record`), trimmed and anonymised, including a
      not found lookup and a 401; the 402 and 502 envelopes hand built
      from the documented error envelope
- [x] 1.7 Replay, estimate, schema gate and gated live tests
      (`SOCIALFETCH_CREDENTIALS_API_KEY` plus
      `SOCIALFETCH_E2E_<TIKTOK|INSTAGRAM|YOUTUBE|X>_HANDLE`)
- [x] 1.8 `deno task check && deno task test` pass with no network

## 2. Open

- [ ] 2.1 Run the gated live tests once against Social Fetch
- [ ] 2.2 TikTok videos `hostMedia` as a composite line, if wanted
