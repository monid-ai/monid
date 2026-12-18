# Proposal: add-connector-postware

## Why

Postware is the business database for AI agents: ready-made data models for
people, organizations, deals, invoices, subscriptions, tickets and more, in a
private workspace per customer, behind a plain JSON API. It is sold through
gateways by the call, and it fits the connector standard without any engine
change: one host, bearer auth, synchronous calls, one flat price per call.

## What Changes

- **connectors/postware**: 6 endpoints against `https://api.postware.ai`,
  bearer auth, one pool (US dollars), a provider-level `output.fromError`
  for Postware's `{error: {code, message, details}}` envelope.
  - `POST /platform/agent/workspaces`: create one private workspace per
    buyer. The returned `slug` is the `workspace` path parameter of every
    data call, and the `slug` path parameter of the workspace check.
  - `GET /platform/agent/workspaces/{slug}`: status and `free_calls_left`.
    Free and not counted.
  - `GET /w/{workspace}/v1/schema` and `GET /w/{workspace}/v1/schema/{model}`:
    list the models, then read one model's fields, duplicate rules and an
    example.
  - `POST /w/{workspace}/v1/{model}/query` and
    `POST /w/{workspace}/v1/{model}/upsert`: find records, and create or
    update one by the model's own duplicate rules. These two take any of the
    models, so a buyer can reach every record type through them.
- **Billing**: the published gateway terms
  (https://postware.ai/docs/gateways): `0.001` USD for each successful call,
  nothing for a call that fails (4xx and 5xx are zero-billed by the engine),
  and the workspace check is free. The first 500 calls a month in each
  workspace are free upstream; the connector prices the list rate and does not
  model that allowance.
- **Not included**: record create, read, update and delete by id, batch,
  search, stats, imports and exports. They follow the same pattern and can be
  added in a later change if wanted.

Docs: https://postware.ai/docs/gateways, https://postware.ai/docs/api
MCP endpoint, for agents that prefer it: https://api.postware.ai/mcp

## Non-goals

No schema or engine change. No new category.
