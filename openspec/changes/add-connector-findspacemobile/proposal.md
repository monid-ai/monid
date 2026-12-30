# Proposal: add-connector-findspacemobile

## Why

Agents answering satellite-to-phone regulatory questions currently have
no catalog lookup for FCC filings, stored filing text, or a compiled
FCC + ITU + country-approval + spectrum profile. FindSpaceMobile
(https://findspacemobile.com) already tracks that public record for
operators such as AST SpaceMobile, SpaceX, Rocket Lab, Iridium, Viasat
and partners. The paid Monid surface is
`https://findspacemobile.com/api/monid/v1`, authenticated with a
Monid-injected bearer key. The public MCP at `/mcp` is a separate,
currently unauthenticated site feature and is not this connector.

The `/api/monid/v1` routes are being built in parallel. This change
pins the request and response shapes the connector bills against so
the API can match them.

## What Changes

- **connectors/findspacemobile**: three synchronous GETs, bearer auth,
  one US-dollar pool.
  - `GET /filings` — FCC filings search (`query`, `company`,
    `dateFrom`, `dateTo`, `page`, `pageSize` ≤ 25). Flat $0.01 per
    call, empty pages included.
  - `GET /filings/{id}` — filing metadata plus paginated stored
    document text. $0.03 when `hasStoredText` is true; $0 when the
    filing has no stored text.
  - `GET /profiles` — regulatory profile for a `company` and/or
    `system`. Flat $0.05 per call.
- Vendor non-2xx settles at zero.
- Synthetic fixtures (no live recordings yet). Identities follow the
  vendor paths: `findspacemobile#filings`,
  `findspacemobile#filings/{id}`, `findspacemobile#profiles`.
- Category: existing `government-data` leaf. No new category.

## Capabilities

- `findspacemobile-connector`.

## Impact

New connector tree. No compiler, engine, or category-registry change.
