# Tasks: add-connector-harbor

## 1. Connector

- [x] 1.1 `provider.ts`: passthrough inject, empty credentials, FREE model,
      `https://harbormarket.ai/api/v1`
- [x] 1.2 Four public endpoints + zod mirrors from OpenAPI 1.0.0
- [x] 1.3 Recorded happy fixtures + synthetic provider-error replay chains
- [x] 1.4 Provider + endpoint replay, schema-gate, and gated-live tests
- [x] 1.5 `deno task check && deno task ids:check && deno task test`