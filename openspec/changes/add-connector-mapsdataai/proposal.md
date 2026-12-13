# Proposal: add-connector-mapsdataai

## Why

MapsData (mapsdata.ai) turns Google Maps into outbound lead lists: every
business in a category across whole regions or named cities in the US,
Canada, the UK and Australia, with the business's website visited for
contact emails and each email verified. The catalog's existing maps
endpoints return listings; this one returns listings joined to a verified
email, which is the row a lead-generation agent actually needs. The vendor
publishes a stable REST API (`/api/v1`, OpenAPI at
`https://mapsdata.ai/api/v1/openapi.json`) with bearer keys.

## What Changes

- **connectors/mapsdataai**: 4 endpoints, `Authorization: Bearer` auth,
  base `https://mapsdata.ai/api/v1`:
  - `mapsdataai#jobs` (`POST /jobs`): ASYNC. Submit, poll the job to a
    terminal status, and return it with the vendor's 24-hour signed link to
    the emails-only CSV (design D2), without the other files and what
    describes the platform's account (design D3). PER_UNIT `RESULT`,
    1 MapsData lead per email, counted from `email_count`, the vendor's own
    billing figure. `total_limit` required (the estimate), at most 50,000.
    A stop cancels the scrape, then settles and returns what it delivered
    (design D5). `dry_run` settles on the submit and bills 0.
    Idempotency-Key derived from the run id. 2-hour run budget, 30 s poll
    cadence.
  - `mapsdataai#categories` (`GET /categories`),
    `mapsdataai#categories/validate` (`GET /categories/validate`),
    `mapsdataai#regions` (`GET /regions`): the free lookups that make a
    valid submission, each for one of the four countries `/jobs` takes.
    FREE.
- **Account errors**: the four MapsData codes about the platform's own
  account answer as the provider being unavailable (design D7).
- **One credit pool** `default` ("MapsData leads"): a lead is a delivered
  row carrying a deliverable email, the unit the vendor bills its own
  subscribers in. Provider-level model FREE; `/jobs` overrides.
- Fixtures are all `synthetic-` (shaped from the vendor's published
  response models); the live tests run only the three lookups and a dry run,
  which spend nothing.

## Capabilities

- `mapsdataai-connector`.

## Non-goals

- `GET /jobs`, `GET /jobs/{id}`, `GET /jobs/{id}/download`,
  `POST /jobs/{id}/cancel`, `GET /usage`, `GET /clients` (see design D1).
- `client_id` on the submit body (design D1).
- The CSV's rows in the output (design D2), and the all-rows and xlsx
  exports (design D3).
- A fresh link once the 24 hours are over (design D1).

## Impact

New connector tree plus four lines in `connectors/ids.lock.json`. No
schema/engine contract change: `ENGINE_VERSION` unchanged, no new `Unit`,
preset, hook or category leaf (`maps` exists).
