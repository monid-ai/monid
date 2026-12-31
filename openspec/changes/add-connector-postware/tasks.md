# Tasks: add-connector-postware

## 1. Provider

- [x] 1.1 `provider.ts`: bearer auth, `https://api.postware.ai`, 30 s
      timeouts, the `default` pool in US dollars, `output.fromError`
- [x] 1.2 `schema/common.ts`: workspace slug and model name patterns

## 2. Endpoints (6)

- [x] 2.1 `create-workspace`, flat 0.001
- [x] 2.2 `check-workspace`, free
- [x] 2.3 `list-models`, `describe-model`, flat 0.001
- [x] 2.4 `query-records`, `upsert-record`, flat 0.001

## 3. Fixtures and tests

- [x] 3.1 Recorded live on 2026-12-02 from a throwaway workspace: list and
      describe (hit and miss), query, upsert (hit and a 400). Ids and
      timestamps are placeholders. No key, header or customer data.
- [x] 3.2 Synthetic, from the gateway docs: create, check (hit and miss), the
      401, the 429 and the `plan_limit` 403
- [x] 3.3 `provider.test.ts`: the literal rate table, the canonical
      description, replay of every endpoint, the schema gates with passing
      near twins, and a live test gated on `POSTWARE_API_KEY` and
      `POSTWARE_E2E_WORKSPACE`

## 4. Wiring

- [x] 4.1 `ids.lock.json`: only the six `postware#` ids are added
- [x] 4.2 `deno task check`, `lint`, `test`, `version:check`
