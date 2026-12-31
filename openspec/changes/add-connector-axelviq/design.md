## D1. Route and credentials

Use the API.market gateway with the standard header preset. AXELVIQ also
offers a direct x402 route. Following a payment challenge would require a
separate spending policy and payer, so there is no fallback between routes.

## D2. Target and usage

Require an explicit domain to prevent an accidental metered lookup of the
provider default. Preserve partial reports, including lookup errors and cache
metadata. Count a successful call once regardless of the number of records.
This is a usage unit. Currency conversion and plan quotas are external.
