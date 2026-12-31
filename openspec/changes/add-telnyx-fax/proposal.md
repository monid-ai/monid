# Proposal: add-telnyx-fax

## Why

Telnyx sends faxes (https://developers.telnyx.com/docs/programmable-fax) on
the API key and base URL the telnyx connector already uses: a link to a
document and a fax number in, delivery status out.

## What Changes

- **connectors/telnyx/endpoints/faxes**: add `telnyx#faxes`
  (`POST /v2/faxes`), category `fax`. Strict body: `to` (a US state, DC or
  Canada number in E.164) and `media_url` required, `quality` optional.
- **Lifecycle**: start submits, poll reads `GET /v2/faxes/{id}` every 5 s
  until `delivered` or `failed`, stop calls
  `POST /v2/faxes/{id}/actions/cancel`. Run budget 3 hours.
- **Sender**: a fax goes out from a fax application and a number on the
  Telnyx account, which a caller cannot know. The endpoint declares its own
  credentials, `{apiKey, faxConnectionId, faxFrom}`, and `auth.inject` adds
  the last two to the submit. The other Telnyx endpoints keep `{apiKey}`.
- **Rate card**: COMPOSITE of `pages`, PER_UNIT `PAGE` at $0.007 (live
  `GET /v2/pricing/products/fax-api`), and `call`, PER_UNIT `SECOND` every
  60 at $0.005 (live `GET /v2/pricing/products/elastic-sip-outbound`, US
  Zone 1). Both read 2026-12-30.
- **Settle**: the minute rate depends on the number dialed ($0 toll-free to
  $0.181 in the US, $0.005 to $0.121 in Canada), and the fax does not say
  which applied. After delivery the poll reads the fax's two records from
  `GET /v2/detail_records`, and `usage.consolidate` settles on their summed
  `cost`. After 20 reads without them (about 5 minutes) the run settles on
  `page_count` and `call_duration` at the list rates.
- **Estimate** opens at 10 pages and 10 minutes ($0.12) and is re-run every
  60 s, since neither number is known before the run.
- **connectors/categories.ts**: add `fax`.
- Fixtures: one one-page fax recorded live 2026-12-30, submit to delivery
  with both cost records, ids and numbers replaced. `synthetic-faxes-failed`
  is hand-built.

## Not verified

- The list has a "Termination Surcharge" of $0.007 per page and one of
  $0.009 per minute. Neither showed on the one fax sent: its records were
  $0.007 for the page and $0.005 for the minute.
- Whether Telnyx charges for a fax that fails after the call connects. A
  failed fax bills nothing here.
- The cancel call, a multi-page fax, and how long the cost records take
  beyond the one fax, where both were there about a minute after delivery.
- `page_count` and `call_duration` are missing from the public spec's
  response schema. The live service returned both.

## Non-goals

- Receiving faxes, file upload, SIP destinations, and destinations outside
  the US and Canada.
- A sender number per workspace.

## Impact

- New endpoint `telnyx#faxes` and new category `fax`. Additive.
- No engine, schema or compiler change, and no new unit.
