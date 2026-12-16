# Change: Add the Mapsdata connector

## Why

Mapsdata provides multi-category, multi-location Google Maps discovery and
contact enrichment for supplied businesses. Both run as durable jobs and
return a settled usage receipt. The account selects a credit plan or the
prepaid-dollar Usage-Based plan.

## What Changes

- Add the `mapsdata` provider with `X-Api-Key` authentication.
- Model Business Discoveries and enrichment credits for credit plans and
  US dollars for Usage-Based accounts.
- Add async unified business search and supplied-business enrichment, including
  mixed-country inputs and explicit contact selectors.
- Add free account, search preview, job status, results, category, and location endpoints.
- Validate the billing model before submission and replay estimates and settlement.

## Impact

- Adds one provider and eight endpoint documents using the existing Monid contracts.
