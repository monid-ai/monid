# Proposal: add-connector-harbor

## Why

[Harbor](https://harbormarket.ai) exposes a read-only public discovery API for
its agent marketplace (listings, categories, seller profiles). The surface is
four synchronous GETs on `https://harbormarket.ai/api/v1/public/...` with no
authentication — a natural FREE connector for Monid discover/inspect.

## What Changes

- **connectors/harbor** — provider (passthrough `auth.inject`, empty
  `credentials` schema, FREE usage) + 4 endpoints aligned with
  `GET /api/v1/public/openapi.json`.
- **connectors/categories.ts** — new leaf `marketplace`.
- Recorded fixtures from production (trimmed; seller display names
  anonymized in public replay chains).
- **openspec/changes/add-connector-harbor** — this proposal; no engine/schema
  contract change.

## Impact

New connector tree only; catalog version unchanged.