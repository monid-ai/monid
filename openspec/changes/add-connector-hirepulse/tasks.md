# Tasks: add-connector-hirepulse

## 1. Connector

- [x] 1.1 `provider.ts`: bearer auth, `https://api.gethirepulse.xyz/v1`,
      US dollar pool, provider-level `fromError` (`detail`, `code`),
      rate-card source in the header comment
- [x] 1.2 `schema/domain.ts`: bare-hostname `domain` body, shared at
      provider level
- [x] 1.3 `company-intent` endpoint def: `PER_UNIT` RESULT at 0.01,
      evidence 1 only for `status: "ok"`
- [x] 1.4 Fixtures recorded from the live API on 2026-12-11 (trimmed):
      happy on the free tier without a key, so it does not show a
      prepaid-key charge; `not_found`; 401 with an unknown credit key
- [x] 1.5 Replay, schema-gate and gated-live tests
- [x] 1.6 `deno task check` and the connector's tests pass with no
      network
