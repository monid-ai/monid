# Proposal: add-connector-fcc-filing-alerts

## Why

Agents answering satellite and telecom regulatory questions currently have
no catalog lookup for stored FCC filings or stored filing text across
tracked operators. FCC Filing Alerts (https://fccfilingalerts.com) already
tracks that public record for operators such as AST SpaceMobile,
SpaceX / Starlink, Rocket Lab, Iridium, Globalstar, Viasat, EchoStar,
AT&T, Verizon, and T-Mobile. The paid Monid surface is
`https://fccfilingalerts.com/api/monid/v1`, authenticated with
`X-API-Key`. Until Monid's key is configured, every route answers 404.
The public MCP at `/mcp` is a separate site feature and is not this
connector.

This change replaces the earlier FindSpaceMobile draft with a
filings-only connector: search stored filings, then read one filing's
stored document text.

## What Changes

- **connectors/fcc-filing-alerts**: two synchronous GETs, `X-API-Key`
  auth, one US-dollar pool.
  - `GET /filings/search` — FCC filings search (`query`, `company`,
    `docket`, `filer`, `source`, `filed_from`, `filed_to`,
    `include_public_comments`, `limit` ≤ 25, `offset`). Flat $0.01 per
    successful call, empty pages included.
  - `GET /filings/{id}` — filing metadata plus a page of stored document
    text (`text_offset`, `text_limit`). $0.03 when `hasStoredText` and
    `billable` are both true; $0 otherwise.
- Vendor non-2xx settles at zero.
- Synthetic fixtures (no live recordings yet). Identities follow the
  vendor paths: `fcc-filing-alerts#filings/search`,
  `fcc-filing-alerts#filings/{id}`.
- Category: existing `government-data` leaf. No new category.
- Input schemas stay endpoint-local. Search and filing retrieval share
  no fragments, so there is no provider `schema/` directory.

## Capabilities

- `fcc-filing-alerts-connector`.

## Non-goals

- Regulatory profile, satellite positions, and spectrum map. Those
  routes belonged to the superseded FindSpaceMobile draft.
- `GET /usage` monthly invoicing. That route is host accounting, not an
  agent capability.
- Internal PDF capture and upload routes on the archive host. Those
  write stored documents; this connector only reads stored text.

## Impact

New connector tree. No compiler, engine, or category-registry change.
