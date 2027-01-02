# Proposal: add-connector-getprospect

## Why

[GetProspect](https://getprospect.com) is a B2B contact data provider: work
emails found and verified, mobile numbers, person and company enrichment, and
people and company search. Lookups are charged only when they are answered, so
the connector needs no new engine capability.

## What Changes

- **connectors/getprospect**: provider (`x-api-key` header on
  `https://api.getprospect.com/v2`) + 9 synchronous POST endpoints:

  | Endpoint | Path | Charged for |
  | --- | --- | --- |
  | `email/find` | `/email/find` | an address found |
  | `email/verify` | `/email/verify` | a definitive verdict |
  | `people/enrich` | `/people/enrich` | a person matched |
  | `companies/enrich` | `/companies/enrich` | a company matched |
  | `phone/find` | `/phone/find` | a mobile number found |
  | `people/search` | `/people/search` | each person returned |
  | `companies/search` | `/companies/search` | each company returned |
  | `people/count` | `/people/count` | free |
  | `search/suggest` | `/search/suggest` | free |

- **One pool per thing GetProspect prices apart** (`email_find`,
  `email_verify`, `person`, `company`, `phone`, `search`), one credit per
  unit. The money rate is agreed with Monid and is not in the def (the
  contactout posture).
- **Usage is counted from the response.** Responses carry no per-call meter,
  so there is no `consolidate`. A miss is free in both shapes it arrives in:
  a 404, or a 200 with `success: false`. `email/verify` counts nothing for a
  string that is no email address: GetProspect answers it `invalid`, free.
- **No option that would move the price of a call is accepted.** Bodies are
  strict, and `enrich_email` / `enrich_phone` on the searches and
  `enrich_phone` on `people/enrich` are left out: each reveals data that has
  its own endpoint and price here.
- **Filters that read a GetProspect workspace are left out** (lists, saved
  and revealed contacts, uploaded lists): every caller shares one account.
- **`lifecycle.start`** rewrites 401, 402, 403 and a 429 for the plan's
  monthly limit, which speak of Monid's own account, as a neutral
  503 with `providerHttpStatus` kept and an ERROR log.
  Every other status is relayed.
- **`output.fromResponse`** removes what speaks of the shared workspace: the
  balance (`metadata.credits`), its lists (`saved`) and whether it paid for a
  value before (`revealed`). `people/search` also drops email addresses and
  `mobile_phone`, `people/enrich` drops `mobile_phone`, and `phone/find` drops email addresses and, on a miss, the
  person, so nobody gets for free or at a search price what another caller
  paid for. `output.fromError` drops `data` for the same reason.
- **Fixtures** are synthetic, built from the published OpenAPI document
  (https://api.getprospect.com/openapi.json) with invented people. Live tests
  are gated on `GETPROSPECT_API_KEY`.

## Capabilities

- `getprospect-connector`.

## Non-goals

- The bulk endpoints: one call would hold up to 50 lookups.
- Reads by id, lists, exports, webhooks, sequences and the other
  account-level routes.

## Impact

New connector tree and 9 new ids in `connectors/ids.lock.json`. No new
`Unit`, preset, hook or category, and no compiler or engine change.
