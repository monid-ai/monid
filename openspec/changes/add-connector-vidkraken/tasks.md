# Tasks: add-connector-vidkraken

## 1. Provider

- [x] 1.1 `provider.ts`: meta + 3 notes, bearer auth, baseUrl
      `https://vidkraken.com/api/v2`, timeouts (30 s / 30 min / poll 5 s),
      `lifecycle.start` (idempotent submit) / `poll`, dollar pool

## 2. Endpoint

- [x] 2.1 `download`: wire-body mirror, `format` default `audio`, leaf
      PER_UNIT $0.002 per MB, per-format estimate, `billedBandwidthMb`
      evidence

## 3. Verify

- [x] 3.1 Synthetic chains: completed, failed, completed with no size,
      submit rejected (429), status GET 503
- [x] 3.2 `deno task check`, `deno task test`, `deno task lint`
- [x] 3.3 `connectors/ids.lock.json` gains `vidkraken#download`
- [ ] 3.4 Live test with the dedicated Monid key (`VIDKRAKEN_API_KEY`)
