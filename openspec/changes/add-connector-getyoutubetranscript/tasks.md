# Tasks: add-connector-getyoutubetranscript

## 1. Connector

- [x] 1.1 Read the vendor OpenAPI (`/openapi.json`, 2026-12-08): 22
      operations, 7 in scope, host `https://getyoutubetranscript.com`,
      base `/api/v1`, `x-api-key` or `Authorization: Bearer`
- [x] 1.2 Read the rate card (`/pricing`, 2026-12-08): 1 credit per
      successful call; failed calls free; AI transcripts 3 credits per
      minute (out of scope); cheapest standing rate $1.50 per 1,000
- [x] 1.3 `provider.ts`: header auth, base URL, credit pool, flat
      `PER_CALL` 1 inherited by all seven endpoints (any 2xx, empty list
      pages included, bills 1; any non-2xx bills 0), envelope unwrap
- [x] 1.4 Seven endpoint defs with strict query mirrors; `mode` left out
      of `transcript`
- [x] 1.5 Fixtures recorded with a vendor key (`deno task record`,
      trimmed, 8 live calls) plus 9 synthetic; one private commenter
      and one individual creator replaced by placeholders
- [x] 1.6 Provider suite (rate table, synthesized fns, unwrap, copy
      rules, replays, empty pages billed 1, schema gates with passing
      near-twins) and one suite per endpoint (vendor error billed 0, wire
      shape, schema gate, `mode` refusal on transcript, gated live run)
- [x] 1.7 Seven ids added to `connectors/ids.lock.json`
- [x] 1.8 `deno task check && deno task test` pass with no network

## 2. Hosted side (Monid)

- [ ] 2.1 Broker card: $/credit for "GetYouTubeTranscript credits"
- [ ] 2.2 Provision the vendor key for hosted runs
