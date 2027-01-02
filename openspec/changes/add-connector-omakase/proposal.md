# Proposal: add-connector-omakase

## Why

The catalog enriches companies well when they have an English web presence.
Companies in Japan are identified differently: by corporate number (法人番号),
by JIS prefecture code, and by Japan Standard Industrial Classification code.
Omakase, by TechHub Inc., is a data API over those companies:
search, one company's profile, and the shared mailboxes a company publishes.

The API was released on 2026-12-31. The schemas mirror its published
[OpenAPI document](https://customers.omakasebiz.jp/api/data/v1/openapi.json).
All three endpoints, charged mailbox reads included, are confirmed by live tests
(section 4 of `tasks.md`).

## What Changes

- **connectors/omakase**: 3 synchronous GET endpoints, bearer auth, one pool of
  Omakase credits.
  - `companies/search`: free. At least one of `q`, `prefecture`, `industry`.
  - `companies/enrich`: 0.2 credit per matched company. Exactly one of `id`,
    `corporate_number`, `domain`. A miss is a 404 and free.
  - `companies/emails`: 1 credit per address returned. `limit` is required
    upstream, and it is the whole estimate.
- **Settlement on `credits_used`, never on the item count.** Every 200 states
  the actual charge. Monid's key is a relay key: every read is charged,
  including a repeat in the same month. (A standard key gets repeat reads
  free.) The provider's `consolidate` claims `credits_used` and strips it. The
  engine prunes a 0 claim and falls back to the evidence, so `evidence` reads
  the same field instead of counting items. If the field were missing, nothing
  would be counted.
- **A paid read is sent once.** Omakase charges a retry like any other read. The
  engine never re-sends, but it throws a transport failure as `retriable`, and
  Deno's fetch re-sends by itself when a reused HTTP/1.1 connection closes with
  no response. So the provider sends `Connection: close` on every request, and
  the two paid endpoints share a `lifecycle.start` (`schema/paid-read.ts`) that
  turns a lost or truncated answer into a 502 result. Search is free and keeps
  the engine's default error.
- **Cross-field rules in the schema.** Both identifier rules are unions, so
  they are enforced before the wire instead of only documented.
- **Errors.** `{error: {code, message}}` becomes `{message, error_code?, raw}`,
  the hunterio shape.
- **Limits stated in the notes.** A search by name matches the whole name only,
  `description` is always null for now, many companies have no shared mailbox
  on file, and `source_url` can be the top page of a site instead of the page
  where the address was found.
- **Fixtures** are all `synthetic-`, and stay so: recordings would publish real
  company data. They use fictional companies, an all-zero corporate number, and
  only `example.com` / `example.co.jp` addresses.

## Capabilities

- `omakase-connector`.

## Non-goals

- Personal email addresses and personal names. The API does not return them.
- Money amounts. Prices are not final, so the connector states credits only.

## Impact

New connector tree and 3 ids in `connectors/ids.lock.json`. No engine, shared,
preset, category or compiler change.
