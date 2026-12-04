# Change: Add the Mapsdata connector

## Why

Monid does not currently expose a local-business discovery API that combines
category-and-location search with outcome-priced business and owner contact
enrichment. Mapsdata provides both through durable jobs with explicit settled
usage in each terminal snapshot.

## What Changes

- Add the `mapsdata` provider with `X-Api-Key` authentication.
- Declare its independent Business Discoveries and enrichment-credit pools.
- Add async business-discovery and supplied-business enrichment endpoints.
- Add free job-status, paged-results, location, and category readers.
- Add replay fixtures and tests for lifecycle, estimates, settled usage, and
  free-reader non-rebilling behavior.

## Impact

- Adds one provider and six endpoint documents.
- Does not change the engine, shared contract, or category taxonomy.
