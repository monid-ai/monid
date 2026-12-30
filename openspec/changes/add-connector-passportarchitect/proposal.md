# Proposal: add-connector-passportarchitect

## Why

Agents asked about moving abroad need country facts with a date on them: a tax
rate, the years to citizenship, whether a second passport can be kept. Passport
Architect publishes those as typed observations, each with its verification date
and, where it matters, a qualification, plus named residence programme records
and a dated revision log. It fits the connector standard with no engine change:
one host, one `X-API-Key` header, synchronous read-only GETs.

## What Changes

- **connectors/passportarchitect** - 78 endpoints against
  `https://api.passportarchitect.com`.
  - By subject (10): income tax, investor taxes, business taxes, employment,
    property, residency routes, citizenship, facts for US citizens, pet import
    and country essentials (1 or 2 lookups each).
  - By single question (15): tax residency, capital gains, crypto, inheritance,
    corporate tax, VAT, social security, minimum wage, golden visa, digital
    nomad visa, retirement visa, dual citizenship, visa-free stay, US tax treaty
    and driving (1 lookup each).
  - By subject for two to ten countries (10): the ten subjects above, at the
    subject's price per country.
  - Which countries (31): lists such as no income tax, golden visa or dual
    citizenship (1 per country listed).
  - By field: one country (1), comparison of two to ten countries (1 per
    country), the full profile of a country (12).
  - Across countries: find by criteria and rank (1 per row returned, nothing
    for an empty answer).
  - Programmes: search by type (1 per row), one record (2), two or three
    records side by side (2 each).
  - Dataset revisions (1 per revision returned).
  - Free (3): programme ids for a country, coverage, field definitions.
- **The key is a marketplace key.** The vendor's server answers it one country
  or one short list at a time and closes the bulk and CSV routes and paging.
  The schemas repeat those limits. The subject and question endpoints, the lists,
  the profile, programme search and programme comparison exist for this key only and are not
  in the vendor's OpenAPI; `provider.ts` lists the other differences.
- **One credit pool, lookups, and no meter in the response**, so no
  `consolidate`. No price appears in the connector.
- **The vendor's envelope is passed through unchanged**: `meta`, dates,
  qualifiers and nulls change how a value reads.

## Open before merge

- Price per lookup and the provider terms: to be agreed between Monid and
  Passport Architect. No production key is issued until then.
- Fixtures are generated from the vendor's own server code run locally
  (`synthetic-` prefix). They are re-recorded once a key exists.
- No existing category leaf describes country, tax and residency data, so none
  is declared. `government-data` is not claimed: these are not government
  records.
- Whether Monid can send the vendor a stable per-customer identifier.

## Capabilities

- `passportarchitect-connector`.

## Non-goals

- Bulk routes: `/v1/countries`, `/v1/matrix`, CSV, paging.
- `/v1/scores`, which publishes nothing, and `POST /v1/matrix/compare`, which
  duplicates `GET /v1/compare`.
- Personal tax calculation or eligibility decisions. The vendor's API makes
  none.
