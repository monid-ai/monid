# Tasks: add-connector-sosfinder

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` auth, `https://api.sosfinder.com`,
      "SOSfinder lookups" pool, provider-level `fromError` (`error`),
      120 s request timeout (the API's own budget)
- [x] 1.2 Three endpoint defs + strict input schemas: `search`,
      `ucc/search` (metered by the ported charge policy), `ucc/states`
      (FREE)
- [x] 1.3 Real fixtures recorded against production with a vendor key
      (`search`, `ucc/states`); `ucc/search` synthetic with the recorded
      shape (live liens named private individuals)
- [x] 1.4 Replay, charge-policy table, 401, schema-gate, and gated-live
      tests; the table cross-checked against the vendor's Python
      `is_our_failure`
- [x] 1.5 `connectors/ids.lock.json` gains the three ids
- [x] 1.6 `deno task check && deno task test` pass with no network
