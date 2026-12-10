# Tasks: add-connector-coop

## 1. Provider + category

- [x] 1.1 provider.ts: `https://coopwork.ai`, `X-Coop-Client-Key` header
      auth, the streamable-HTTP `Accept` header, timeouts 30/30, FREE,
      the JSON-RPC `output.fromResponse` (D2), provider notes (the seat
      code, tool failures as `ok: false`, the chat code)
- [x] 1.2 categories.ts: `team-collaboration`

## 2. Endpoints (8)

- [x] 2.1 One folder per MCP tool: `schema/inputs.ts` mirrors the tool's
      `inputSchema` from `tools/list` (2026-12-10); `endpoint.ts` pins the
      tool name as identity and wraps the body in `input.toRequest`
- [x] 2.2 `output.schema`: union of `{ok: false, error}` and the tool's
      structured data (shared shapes in `schema/common.ts`)
- [x] 2.3 ids.lock.json: the eight ids (only these; the lock's existing
      drift on main is left alone)

## 3. Fixtures + tests

- [x] 3.1 Eleven fixtures recorded with `deno task record` against a
      self-hosted Coop with a two-person demo team: one happy answer per
      tool, a task held by another person, an unknown seat code, an unknown
      client key; urls bound to `{{request.url}}`, seat codes and the
      preview token replaced with inert placeholders
- [x] 3.2 provider.test.ts: catalog shape, wire envelope and headers
      (spy transport), every endpoint's replay, English statuses, tool
      failure and JSON-RPC error as `ok: false`, 401 as provider error,
      input validation
- [x] 3.3 endpoint.test.ts per endpoint: the exact recorded structured
      output with ok and text, the 401 provider error, a schema gate (a
      near-valid rejection plus its accepted twin, and `code` required)
      and a gated live check of the shape
- [x] 3.4 Live checks gated on the coop credential (`liveSkip("coop")`:
      `COOP_CREDENTIALS_API_KEY`, or its alias `COOP_API_KEY`; the first
      wins when both are set) + `COOP_LIVE_SEAT_CODE`;
      the four writes also need `COOP_LIVE_WRITE=1` (update_task also
      `COOP_LIVE_TASK_ID`), so a live run never writes to a board by
      accident

## 4. Verification

- [x] 4.1 deno check, lint, fmt on the changed files, coop tests, full test
      suite, version:check, double compile byte-identical
- [ ] 4.2 Live run against coopwork.ai with the client key Coop issues to
      Monid
