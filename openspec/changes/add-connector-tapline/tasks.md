# Tasks: add-connector-tapline

## 1. Connector

- [x] 1.1 `provider.ts`: `X-API-Key` auth, `https://api.tapline.sh`,
      `User-Agent` header, credits pool, `fromError`, 60 s timeouts
- [x] 1.2 25 endpoint defs with strict input mirrors (`schema/inputs.ts`) and the
      per-endpoint card (D2)
- [x] 1.3 `pinterest`, `real-estate`, `shopify` leaves; the 25
      ids in `connectors/ids.lock.json`
- [x] 1.4 One live recording per endpoint, scrubbed and trimmed (D4)
- [x] 1.5 `provider.test.ts` + `test-inputs.json` (D5)
- [x] 1.6 `deno task check && deno task test` pass with no network;
      `deno task test:live connectors/tapline` passes with a key
