# Tasks: add-connector-elsinore

## 1. Connector

- [x] 1.1 `provider.ts`: keyless pass-through auth,
      `https://api.elsinore.app/v1`, provider-level `FREE` model
- [x] 1.2 `schema/common.ts`: seller id, `limit`, `before`, event shape
- [x] 1.3 Five endpoint defs + strict per-endpoint input schemas and
      non-strict output schemas
- [x] 1.4 Fixtures captured from the public API (keyless, curl) + synthetic
      non-2xx chains; provider-level, `{{request.url}}` where bindable
- [x] 1.5 Replay + provider-error + schema-gate + gated-live tests per
      endpoint
- [x] 1.6 `deno task check && deno task test` pass with no network
