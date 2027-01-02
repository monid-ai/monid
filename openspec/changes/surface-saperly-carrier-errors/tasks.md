# Tasks: surface-saperly-carrier-errors

## 1. Establish the surface

- [x] 1.1 Read issue #83 end to end; separate what is fixable in
      `connectors/saperly/**` (error surface, catalog honesty, rate) from
      what is server-side (outbound voice profile whitelist, the masked
      number in four host read paths)
- [x] 1.2 Trace the saperly error path: lifecycle `start` relays a non-2xx
      body as COMPLETED data, the engine forces zero usage, then
      `output.fromError` projects — confirmed by replaying the issue's
      pasted 502 body through the sealed unit
- [x] 1.3 Confirm the in-repo rate: $0.28 per started minute in
      `connectors/saperly` (provider card, `/place-calls` model, tests,
      fixtures) — the $0.30/$0.15 the reporter saw are hosted strings

## 2. Connector

- [x] 2.1 `provider.ts`: `saperlyErrorEnvelope` as `output.fromError` —
      digest `{code, title?, message, carrier?, hint?, raw}` off the WIRE
      body, before the strip
- [x] 2.2 `hint` for the D13 class only (destination coverage, provider
      account owns the fix, $0.00 billed); every other code keeps the
      vendor's own code/title/detail with no invented class
- [x] 2.3 Plumbing parity on the error path: same key list as the success
      strip + `call_control_id`, and the echoed RAW `connection`
      re-projected through the public allowlist
- [x] 2.4 Docs: provider note on destination coverage, `/place-calls`
      description + note, the `to` field, the `phone-number` resource note

## 3. Tests

- [x] 3.1 `fixtures/synthetic-call-carrier-rejected.json` — the issue's
      502 body with the v3 call control id genericized, headers and the
      destination number stripped
- [x] 3.2 Carrier test: `code` `10010`, `carrier` `{telnyx, D13}`, the
      carrier detail verbatim, a hint naming the profile and $0.00, zero
      usage, and no `call_control_id`/`rateCentsPerMin`/`costCents` in
      `raw`
- [x] 3.3 Consent-refusal test (the existing 403 fixture, now echoing
      `connectionId` + a RAW `connection`): vendor `code`/`message`
      survives, no implied `carrier`/`hint`, and the error strip removes
      the internal ids exactly as the success path does
- [x] 3.4 `deno task check`, `test`, `lint`, `fmt`, `compiler:compile`
      (twice), `ids:check`, `version:check` all green; every test
      zero-network
