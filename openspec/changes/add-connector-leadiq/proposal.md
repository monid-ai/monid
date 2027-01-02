# Proposal: add-connector-leadiq

## Why

[LeadIQ](https://leadiq.com) is a B2B contact data provider. Submitted by
the vendor. The connector calls the public data API
(https://data.leadiq.com, described by the vendor's OpenAPI spec at
https://data.leadiq.com/openapi.json) and adds a waterfall-friendly
provider to `people-enrichment`: one work email or one phone number for a
person, billed only when found, plus email verification.

## What Changes

- **connectors/leadiq** — provider (`presets.auth.header("X-API-Key")` on
  `https://data.leadiq.com`) + 4 synchronous endpoints:
  `v1/emails/find`, `v1/phones/find`, `v1/emails/verify` and `v1/credits`.
  Ids are derived from the vendor paths.
- **Billing** — LeadIQ charges by data point and its responses carry no
  usage meter, so there is no `usage.consolidate`. The pools ARE the data
  points (`work_email`, `phone`, `email_verification`), each line
  `amount: 1`; what a data point costs is the broker card's job.
  - `emails/find`, `phones/find`: `PER_UNIT` on `RESULT`; evidence is 1
    when the response says `found: true`, else 0.
  - `emails/verify`: `PER_UNIT` on `RESULT`; evidence counts the slots
    LeadIQ itself marks `charged: true` (a repeated address is charged
    once, a slot without a verdict is not charged). The estimate is one
    per address, an upper bound.
  - `credits`: `FREE`.
- **Shared schema** — `schema/person-clue.ts`, the person-identification
  input of the two find endpoints. Strict; every field optional, as the
  vendor's. The cross-field rule (an id, a LinkedIn URL or id, an email,
  or a name together with a company) cannot survive compilation and is
  stated in `notes`; LeadIQ answers a free 400 when it is not met.
- **Errors** — provider-level `output.fromError` digests the vendor's flat
  `{code, message, details?}` body. Provider errors are data with zero
  usage.
- **Fixtures** — the happy chains are recorded (`deno task record`) and
  hand-minimized: personal values (email, phone, person id, LinkedIn URL)
  and account values (balance, plan prices) are placeholders of the same
  shape. Miss and provider-error chains are synthetic (`synthetic-`
  prefix), from the vendor's published response schema.
- **ids.lock.json** — the 4 new ids.
- **openspec/changes/add-connector-leadiq** — this proposal; no
  `design.md` (no schema/engine contract change, no new Units).

## Capabilities

- `leadiq-connector`.

## Ambiguous clues

An earlier version of the vendor's API answered `found: false` for a clue
that matched several people and could charge the profile price for up to
two of them, a charge the response did not report. The vendor changed
both find endpoints: such a clue now answers the best match among them,
charged as the one contact it returns, and `found: false` is never
charged. Evidence on `found` is therefore exact.

## Non-goals

- The vendor's other routes (`people/search`, `people/enrich`,
  `people/reverse-lookup`, `companies/search`, `companies/enrich`): a
  later change.
- OAuth access tokens: the connector authenticates with an API key only.

## Impact

New connector tree only; no schema/engine/compiler changes — version
stays.
