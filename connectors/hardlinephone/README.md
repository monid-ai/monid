# Hardline Phone connector

[hardlinephone.com](https://hardlinephone.com) rents dedicated,
physically-located-in-the-US Android phones — a real US number and data plan —
and exposes full remote control over them. This connector wraps that surface for
Monid.

## Transport note

The vendor's native API is a single MCP (Model Context Protocol) JSON-RPC 2.0
endpoint, `POST https://hardlinephone.com/mcp` — every action is
`{"method":"tools/call","params":{"name":"<tool>","arguments":{...}}}` against
the same URL, not a per-action REST path. Each endpoint here pins its own
`params.name` in `input.toRequest` and unwraps the MCP
`result.content`/`result.isError` envelope back into a plain
`{ok, message, ...}` object in `output.fromResponse`, so from a Monid caller's
point of view this still reads like one ordinary REST action per endpoint. See
the doc comment at the top of `provider.ts` for the full rationale.

## Auth

A per-user Bearer API token, generated at
https://hardlinephone.com/users/settings (the vendor's own MCP docs,
https://hardlinephone.com/mcp-docs, cover how to mint one). Set
`HARDLINEPHONE_CREDENTIALS_API_KEY` (or the bare `HARDLINEPHONE_API_KEY` alias)
for local/live runs.

## Endpoints (all 20 of the vendor's MCP tools)

Read-only / status:

- `list_plans` — available subscription plans and prices
- `get_balance` — the caller's account balance
- `list_remote_androids` — the caller's rented devices and their `hardware_id`s
- `remote_device_status` — battery, Wi-Fi, mobile signal, uptime,
  screen/keyguard state
- `list_subscriptions` — the caller's subscriptions, active and cancelled

Remote control:

- `remote_wake`, `remote_tap`, `remote_swipe`, `remote_key`, `remote_text`
- `remote_stay_awake` — read or set "keep screen on while charging"
- `remote_screenshot` / `remote_screenshot_url` — inline base64 PNG or a
  short-lived hosted image URL

Camera (devices with the physical webcam add-on):

- `remote_camera_photo` / `remote_camera_photo_url` — inline base64 JPEG or a
  short-lived hosted URL

Billing/account (move the caller's own hardlinephone balance, not Monid credits
— every endpoint here stays FREE at the Monid layer regardless; see
`provider.ts`'s doc comment):

- `buy_plan` — purchase a device subscription, debits the balance immediately
- `request_topup` / `confirm_topup_sent` — the two-step crypto top-up flow
- `withdraw` — request a payout from the balance
- `cancel_subscription` — cancel by id

## Fixtures

The `fixtures/*.json` files are synthetic replay examples, not live recordings:
every phone number is a fictional 555 number, every
`hardware_id`/`subscription_id`, balance, wallet address, email, and image
URL/base64 blob is made up (e.g. `+1 (555) 010-1234`, `user@example.com`,
`bc1qexampleaddress...`, `abc123.png`). They exist to test the JSON-RPC
request/response wrapping without touching real accounts, customer data, or
production DB ids. Replace them with live `deno task record` captures before
merging to the catalog.
