# Proposal: add-connector-lobstr

## Why

lobstr.io (lobstr.io) sells structured data from websites to agents: local
businesses and their reviews, hotels and stays, homes for sale and rent,
classifieds, products, news, images, YouTube, X profiles and posts,
LinkedIn jobs, Stack Overflow, and the contacts on a company's website.
Every operation is one synchronous call on ONE wire surface,
`POST https://api.lobstr.io/v2/run` with `{source, operation, options}`,
Bearer auth, answering one page of records with the same fields every time.
Each answer reports the credits it consumed (`cost.credits`) next to a field
that must never reach a caller (`balance`, the account's credits): the
contextdev posture.

The catalog is public and machine-readable (`GET /v2/catalog`, one contract
per operation with its input JSON Schema, price, pagination and deadline),
so the connector is GENERATED, the apify way, and refreshed by re-running
the script.

## What Changes

- **connectors/lobstr**: 53 synchronous endpoints, one per lobstr.io
  operation a caller can run without a connected site account, ids
  `lobstr#<source>/<resource>/<verb>` (`lobstr#google-maps/places/search`).
  Each pins its operation in `toRequest` and its `options` as static zod;
  `fields`, `limit` (operations that answer several records) and
  `timeout_s` ride beside them.
- **scripts/lobstr-scaffold.ts** (`deno task lobstr:scaffold`): writes every
  endpoint and `test-inputs.json` from the public catalog (design D2).
- **Billing**: one pool, lobstr.io credits; the claim is `cost.credits`;
  the card is PER_UNIT·PAGE at the catalog's price, a page counted only
  when it holds records (design D3).
- **Four leaf categories**: `real-estate`, `classifieds`, `pinterest`,
  `stackoverflow`.
- **Fixtures**: four shared chains recorded through lobstr.io (a page, an
  empty page, a one-record answer, a 404) and a recorded 402 (design D5).

## Capabilities

- `lobstr-connector`.

## Non-goals

- **No operation that needs a connected site account** (21 of 75 today:
  Sales Navigator, leboncoin messages and phones, Facebook Marketplace
  conversations and sellers, X timelines, searches, followers and the
  rest): a Monid caller cannot connect a session (design D4).
- **No output schemas** yet: every contract publishes its record schema
  (`record`); this change lists each record's top-level fields in the
  `fields` description only. A follow-up can generate passthrough output
  documentation (D29).
