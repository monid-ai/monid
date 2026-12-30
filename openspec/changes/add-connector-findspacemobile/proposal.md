# Proposal: add-connector-findspacemobile

## Why

Agents answering satellite-to-phone regulatory questions currently have
no catalog lookup for FCC filings, stored filing text, or a compiled
FCC + ITU + country-approval + spectrum profile. FindSpaceMobile
(https://findspacemobile.com) already tracks that public record for
operators such as AST SpaceMobile, SpaceX, Rocket Lab, Iridium, Viasat
and partners. The paid Monid surface is live at
`https://findspacemobile.com/api/monid/v1`, authenticated with
`X-API-Key` (the API also accepts `Authorization: Bearer`). Until
Monid's key is configured, every route answers 404. The public MCP at
`/mcp` is a separate site feature and is not this connector.

## What Changes

- **connectors/findspacemobile**: three synchronous GETs, `X-API-Key`
  auth, one US-dollar pool.
  - `GET /fcc-filings` — FCC filings search (`query`, `company`,
    `filer`, `source`, `filed_from`, `filed_to`,
    `include_public_comments`, `limit` ≤ 25, `offset`). Flat $0.01 per
    call, empty pages included.
  - `GET /fcc-filing` — filing metadata plus a page of stored document
    text (`id`, `text_offset`, `text_limit`). $0.03 when
    `hasStoredText` and `billable` are true; $0 when the filing has no
    stored text.
  - `GET /regulatory-profile` — regulatory profile for a `company`
    and/or `system`. Flat $0.05 per call.
- Vendor non-2xx settles at zero.
- Synthetic fixtures (no live recordings yet). Identities follow the
  vendor paths: `findspacemobile#fcc-filings`,
  `findspacemobile#fcc-filing`, `findspacemobile#regulatory-profile`.
- Category: existing `government-data` leaf. No new category.

## Capabilities

- `findspacemobile-connector`.

## Impact

New connector tree. No compiler, engine, or category-registry change.
