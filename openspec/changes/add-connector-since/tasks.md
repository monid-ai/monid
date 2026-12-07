# Tasks: add-connector-since

## 1. Connector

- [x] 1.1 `provider.ts`: bearer auth, `https://api.since.dev/v1`, FREE
      model, provider-level `fromError` (`message` then `error`)
- [x] 1.2 `software-changes` leaf in `connectors/categories.ts`
- [x] 1.3 Three endpoint defs with strict input mirrors of Since.dev's
      route schemas (calendar filters, model id, registry + name)
- [x] 1.4 Real fixtures recorded with `deno task record` (trimmed),
      hand-moved into provider-level chains, plus one recorded 404
- [x] 1.5 Replay, schema-gate and gated-live tests per endpoint; a bundle
      test pins the three ids and the shared synthesized FREE entry
- [x] 1.6 `connectors/ids.lock.json` gains the three ids
- [x] 1.7 `deno task check && deno task test` pass with no network
