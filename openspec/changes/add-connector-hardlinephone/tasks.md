# Tasks: add-connector-hardlinephone

## 1. Vendor surface

- [x] 1.1 Map the MCP `tools/list` schemas and `tools/call` responses:
      Bearer auth, text/image/`resource_link` content blocks, tool-level
      failures via `result.isError`, and JSON-RPC errors on HTTP 401.
- [x] 1.2 Confirm responses carry no vendor per-call cost field. Every
      endpoint is FREE at the Monid layer, including the billing endpoints,
      which settle against the caller's own vendor-side balance.
- [ ] 1.3 Record live fixtures with `deno task record` and replace the
      synthetic examples. Requires a funded account with a rented device
      (camera-equipped for the camera endpoints).

## 2. Provider

- [x] 2.1 `provider.ts`: Bearer auth, base URL `https://hardlinephone.com`,
      20 s timeouts, provider-level `UsageModelKind.FREE`.

## 3. Endpoints (20)

- [x] 3.1 Reads: `list_plans`, `get_balance`, `list_remote_androids`,
      `list_subscriptions`, `remote_device_status`.
- [x] 3.2 Remote control: `remote_wake`, `remote_tap`, `remote_swipe`,
      `remote_key`, `remote_text`, `remote_stay_awake`.
- [x] 3.3 Screenshots: `remote_screenshot` (inline image) and
      `remote_screenshot_url` (`resource_link` URL).
- [x] 3.4 Camera: `remote_camera_photo` (inline image) and
      `remote_camera_photo_url` (`resource_link` URL).
- [x] 3.5 Billing: `buy_plan`, `request_topup`, `confirm_topup_sent`,
      `withdraw`, `cancel_subscription`.
- [x] 3.6 Share one crypto enum between `request_topup` and
      `confirm_topup_sent` (`schema/crypto.ts`).
- [x] 3.7 Map text, image, and resource-link responses in
      `output.fromResponse`, and JSON-RPC error envelopes in
      `output.fromError`.

## 4. Tests and fixtures

- [x] 4.1 Add a synthetic `happy.json` fixture per endpoint.
- [x] 4.2 Cover error paths with representative fixtures: 401 unauthorized
      (`get_balance`), tool-level failure in a 200 (`remote_wake`), and
      billing failures (`buy_plan`, `withdraw`, `cancel_subscription`).
- [x] 4.3 Cover both read and write modes of `remote_stay_awake`.
- [x] 4.4 Keep live tests for state-changing billing endpoints disabled
      (`ignore: true`): `buy_plan`, `withdraw`, `confirm_topup_sent`,
      `request_topup`, `cancel_subscription`.
- [x] 4.5 Lock endpoint IDs with `deno task ids:check --update`.
- [x] 4.6 Pass `deno task check`, `deno lint`, `deno fmt --check`, and the
      hardlinephone replay tests.
- [ ] 4.7 Run `deno task test:live` with a real `HARDLINEPHONE_API_KEY` and
      `HARDLINEPHONE_TEST_HARDWARE_ID`.

## 5. Docs and submission

- [x] 5.1 Add `connectors/hardlinephone/README.md`.
- [x] 5.2 Confirm the root `README.md` needs no connector-list edit (it has
      no catalog table).
- [ ] 5.3 Open the PR and email hello@monid.ai with the company name, docs
      link (`https://hardlinephone.com/mcp-docs`), and PR link.
