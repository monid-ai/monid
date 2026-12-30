# Proposal: add-connector-hardlinephone

## Why

Hardline Phone rents dedicated, physically-located-in-the-US Android phones
with a real US number and data plan, and exposes full remote control over
MCP: screenshots, taps, swipes, key presses, text entry, and live
diagnostics. Nothing in the current catalog gives an agent a real,
programmatically-controllable US mobile device and number — useful for
SMS/OTP verification flows, testing an app on genuine hardware, or any task
that needs to look like it is actually coming from a US phone rather than an
emulator. It is also a new category for this repo: the first connector whose
vendor API surface is itself an MCP JSON-RPC server rather than a
conventional REST API.

## What Changes

- **connectors/hardlinephone** — all 20 endpoints the vendor's MCP server
  exposes, against its single `POST https://hardlinephone.com/mcp`
  JSON-RPC 2.0 endpoint, Bearer auth, FREE at the Monid usage layer across
  the board, including billing. The vendor has no per-call price list; real
  money moves only vendor-side, out of the caller's own already-funded
  balance, never Monid credits.
  - Read/status: `list_plans`, `get_balance`, `list_remote_androids`,
    `remote_device_status`, `list_subscriptions`.
  - Remote control: `remote_wake`, `remote_tap`, `remote_swipe`,
    `remote_key`, `remote_text`, `remote_stay_awake`, `remote_screenshot`,
    `remote_screenshot_url`.
  - Camera: `remote_camera_photo`, `remote_camera_photo_url`.
  - Billing/account: `buy_plan`, `request_topup`, `confirm_topup_sent`,
    `withdraw`, `cancel_subscription` — plain stateless endpoints, same
    shape as everything else (see Non-goals for why these are NOT modeled
    as a `resources/` lifecycle).
- **MCP-as-wire-format, not REST.** Each endpoint pins its own
  `params.name` inside `input.toRequest`, wrapping its caller-facing
  argument schema into the vendor's `{"method":"tools/call","params":
  {"name":...,"arguments":{...}}}` envelope, and `output.fromResponse`
  unwraps `result.content`/`result.isError` back into a plain `{ok,
  message, ...}` (plus `imageUrl` for the two hosted-URL image endpoints,
  or `imageBase64`/`mimeType` for the two inline-image endpoints,
  `remote_screenshot` and `remote_camera_photo`). So every endpoint still
  presents as one action per id even though all 20 of them share a
  single literal wire path.
- **No consolidate.** The vendor reports no machine-readable cost receipt on
  its responses — not even on the billing endpoints, which settle entirely
  against the vendor's own balance ledger, invisible to Monid — so no
  `usage.consolidate` is declared; FREE is synthesized by the compiler for
  every endpoint.
- **State-mutating live tests stay off by default.** `buy_plan` debits a real
  balance for a real subscription, `withdraw` debits a real balance,
  `confirm_topup_sent` and `request_topup` page vendor staff, and
  `cancel_subscription` cancels a real subscription — their
  `endpoint.test.ts` live cases are `ignore: true` unconditionally (not gated
  on `liveSkip`, which would otherwise run them whenever a credential is
  present).
- One `happy.json` fixture per endpoint, plus one 401-unauthorized and a
  few tool-level-error (HTTP 200, `isError:true`) fixtures on representative
  endpoints. These are synthetic examples with invented IDs, fictional phone
  numbers, and placeholder addresses/emails/images — never live recordings
  or real customer data; replace via `deno task record` before merging (see
  `connectors/hardlinephone/README.md`).

## Capabilities

- `hardlinephone-connector`.

## Non-goals

- **No `resources/phone-number/resource.ts` lifecycle** for the billing
  endpoints. The subscription is priced and billed entirely vendor-side out
  of the caller's own pre-funded balance, so there is nothing for Monid to
  meter or own — plain endpoints cover it.
- No new category leaves: the connector uses the existing `agentic-phone`
  leaf everywhere.

## Impact

New connector tree + README row. No new `Unit`, preset, or hook, and no
schema/engine change — `presets.auth.bearer()` and `UsageModelKind.FREE`
already exist, and every endpoint uses the plain declarative request/response
path (no lifecycle, no resource binding).
