# Proposal: add-connector-rewuu

## Why

Rewuu (rewuu.com) is AI customer feedback software that asks follow-up
questions. Its public REST API (`https://rewuu.com/api/rest/v1`) makes
feedback forms, sends events that can start a conversation, and reads the
original conversations and withdrawals for one business. The API is
documented publicly at `https://rewuu.com/docs/api` (read 2026-12-12).

The connector is BYOK: the caller supplies the business's own Rewuu API
key (`Authorization: Bearer rwu_...`), and every call draws on that
business's own Rewuu plan. Monid buys no shared balance, so the caller's
bill through Monid is zero (design D2). Everything the connector needs
already exists in the contract: Bearer auth, path and query parameters,
one lifecycle start for the two POSTs, and the FREE model. No engine,
schema or compiler change.

## What Changes

- **connectors/rewuu**: 10 endpoints on one host,
  `https://rewuu.com/api/rest/v1`, `presets.auth.bearer()`, every doc
  FREE.

  | id (`rewuu#` +) | upstream | execution |
  | --- | --- | --- |
  | `me` | `GET /me` | declarative |
  | `forms` | `GET /forms` | declarative, cursor page |
  | `forms/{form_id}` | `GET /forms/{form_id}` | declarative |
  | `forms/options` | `GET /forms/options` | declarative |
  | `forms/create` | `POST /forms` | lifecycle start, Idempotency-Key |
  | `events` | `POST /events` | lifecycle start, Idempotency-Key |
  | `individual-links` | `GET /individual-links` | declarative |
  | `conversations` | `GET /conversations` | declarative, cursor page |
  | `conversations/{conversation_id}` | `GET /conversations/{conversation_id}` | declarative |
  | `withdrawals` | `GET /withdrawals` | declarative, cursor page |

- **One new category leaf**, `customer-feedback`, named for what the
  vendor's product does: collect and read customer feedback.
- **`connectors/ids.lock.json`** regenerated with the ten new identities.
  The regeneration also carries drift already merged on `main` (bytedance,
  fundable, hunterio, litescrape, magic-hour, orbit, search1api and
  suzanne) so that `deno task ids:check` passes; that drift is not part of
  this change's scope and is called out in the PR.
- **No provider hooks**: no `output.fromResponse`, no `fromError`, no
  `consolidate`, no timeouts beyond the contract defaults.

## Capabilities

- `rewuu-connector`.

## Precedents

- channel3: a host-level Bearer/header connector with strict query mirrors
  and one page per run.
- vaquill: a vendor-metered provider compared against a BYOK provider; the
  difference here is that Rewuu reports no meter to Monid at all.
- outbound-dev: a run-stable `Idempotency-Key` on the wire, asserted in
  `provider.test.ts`.
- heygen: one shared `lifecycle.start` fn referenced by more than one doc,
  so the compiler interns one fn table entry.

## Non-goals

- **Webhooks and bulk events** (`GET/POST/DELETE /webhooks`,
  `POST /events/bulk`, `GET /events/bulk/{id}`). They are account-scope
  surfaces and belong to a webhook change, not this connector.
- **OAuth and the MCP connector.** The REST API's API keys are the
  supported entry here; OAuth is the MCP surface's own auth.
- **Rule-set editing outside a form's `rules` choice.** `rules:write` is
  an MCP-only scope, and API keys never hold it.
- **A Monid-settled credit model.** The vendor bills the caller's own
  account; there is no shared wallet to meter (design D2).
- **Live fixtures.** No Rewuu key is held in this repo; every fixture is
  synthetic and prefixed `synthetic-`.

## Impact

New connector tree, one category leaf, one regenerated identity lock. No
schema, compiler or engine change: `ENGINE_VERSION` is unchanged, no new
`Unit`, no new preset, no new hook. Every existing doc compiles
byte-identically.
