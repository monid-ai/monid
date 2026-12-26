# Proposal: add-connector-ohfax

## Why

The catalog has no fax endpoint. Courts, clinics, insurers and the IRS still
take documents by fax.

## What Changes

- **connectors/ohfax**: bearer auth on `https://app.ohfax.com`, one US dollar
  pool, and two endpoints:
  - `ohfax#quote` (`POST /api/v1/quotes`): checks the number and the PDF. Free.
  - `ohfax#send` (`POST /api/v1/quotes`, then `POST /api/v1/faxes`): sends the
    fax and polls `GET /api/v1/faxes/{id}` until it is delivered or fails.
- **Billing**: `send` is a flat PER_CALL of 2.00 (https://ohfax.com/pricing,
  read 2026-12-24). A fax that is not delivered ends as an error and bills
  zero. Oh Fax refunds it to the account.
- **connectors/categories.ts**: a `fax` leaf.

No schema, engine or compiler change, so there is no `design.md`.

## Non-goals

- Receiving faxes. Numbers are rented by the week or month and deliver by
  email, so they need a resource and their own change.
- `GET /api/v1/faxes/{id}` as an endpoint. The id alone reads a fax, and one
  key serves every caller. `send` already returns the final state.
