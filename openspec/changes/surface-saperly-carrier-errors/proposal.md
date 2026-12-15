# Proposal: surface-saperly-carrier-errors

## Why

Issue monid-ai/monid#83: a workspace provisioned a US number ($2 rent) and
placed an outbound call to a Saudi (+966) mobile. Saperly accepted the
call, dialed it, and the carrier refused it — Telnyx
`403 Dialed Number is not included in whitelisted countries D13`, relayed
as HTTP 502 with `errors[0].code` `10010` and
`the_carrier_error.error_code` `D13`. The run failed, billed $0.00 (as
documented), and the caller was left with a raw carrier envelope inside a
stringified failure reason: no normalized `code`, no `message`, no hint,
plus the carrier's own `v3:` call-control id.

Two of the issue's three problems are not this repo's: the outbound voice
profile belongs to Saperly's account (only the provider can add a
destination country), and the masked number in every read path is a
redaction the host applies. What IS this repo's: the connector relays a
carrier refusal in the carrier's own shape, and the catalog never said
outbound coverage is bounded by a profile the caller does not own. That
second half is what made a $2 number dead weight — the buyer had to spend
money to learn it.

## What Changes

- **A carrier refusal now names itself.** `provider.output.fromError`
  becomes `saperlyErrorEnvelope` — the same plumbing strip as the success
  path, plus a digest: `{code, title?, message, carrier?: {name, code},
  hint?, raw}`. `code` is the vendor's own (`errors[0].code` here,
  `10010`), `carrier` lifts `the_carrier_error.error_code` (`D13`), and
  `hint` states the fix and that nothing billed for the D13 class. The
  stripped body still rides under `raw` (design D12 — digest, never hide).
- **Plumbing strip holds on the error path, key for key.** The same
  cost-side/plumbing list (`rateCentsPerMin`, `costCents`,
  `connectionId`, …) now also removes the carrier's
  `call_control_id`, and an echoed RAW `connection` is re-projected
  through the public allowlist — so no internal id reaches a caller
  through an error body either.
- **Destination coverage is stated before the money.** Provider note,
  `/place-calls` description + operational notes, the `to` field, and
  the `phone-number` resource note all say: coverage is the provider's
  outbound voice profile, a country outside it is refused by the carrier
  AFTER acceptance (`D13`, not a consent/opt-out refusal), the failed
  call bills $0.00, and the number's $2/month rent continues.
- **The rate is confirmed, not changed.** `connectors/saperly` declares
  $0.28 per started minute everywhere (provider rate card, `/place-calls`
  `every: 60` at `0.28`, the test pins, the fixtures' carrier
  `rateCentsPerMin: 26`). The `$0.30`/`$0.15` the reporter saw come from
  the hosted `inspect` summary and post-run hint in `monid-services`, not
  from this repo — nothing here is edited to chase them.

## Capabilities

- `saperly-connector`.

## Non-goals

- Whitelisting +966 or any destination on the outbound voice profile,
  and any self-serve coverage probe: the profile is Saperly's account
  setting. This change makes the refusal legible, not the destination
  reachable.
- The masked number in `/list-numbers`, `/get-numbers`, run JSON and
  `resources get`: four read paths in the host, all outside this repo.
- A carrier-coverage table in the catalog. Neither Saperly's OpenAPI nor
  its docs publish `whitelisted_destinations`, so a table here would be
  invented; the note says where the answer lives instead.
- Touching the `$0.30`/`$0.15` strings: they live in the hosted adaptor
  (D11 parity), not in the connector.

## Impact

Connector-only (`connectors/saperly/**` + this change record). No schema /
engine / compiler contract change, `ENGINE_VERSION` unchanged, no endpoint
or resource id added or renamed (`connectors/ids.lock.json` unchanged).
The provider fn table gains one entry (`saperlyErrorEnvelope`); the
success projection's source grew one key (`call_control_id`).
