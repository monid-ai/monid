# UnitCostLab connector

## ADDED Requirements

### Requirement: Stable provider and route

The provider SHALL use bearer authentication at `https://api.unitcostlab.com`
and expose `unitcostlab#v1/cn-us-landed-cost` as POST `/v1/cn-us-landed-cost`.
The endpoint SHALL inherit the provider's per-call USD rate and error handler.

#### Scenario: Successful estimate

- **WHEN** the provider returns HTTP 200 for a shipment
- **THEN** the engine returns the estimate and reports one CALL costing $0.12,
  independent of how many freight modes the buyer compares.

#### Scenario: Provider rejects a request

- **WHEN** the provider returns a validation or authentication error
- **THEN** the error projection retains the raw response and a useful message,
  and both credit usage and evidence are empty.

### Requirement: Input fidelity

The schema SHALL require quantity and positive unit FOB, reject unknown keys,
limit the corridor to CN or HK to US and accept only 6, 8 or 10 HTS digits
when a code is supplied. Endpoint notes SHALL describe description-only lookup,
pricing limits and carrier comparison constraints.

#### Scenario: Two-decimal prices

- **WHEN** the buyer sends a $19.99 selling price, $2.49 fulfillment cost and
  a $640.29 air quote
- **THEN** the compiled schema accepts the numbers and preserves the provider's
  landed totals, selected-mode prices and alternative-mode limits.

#### Scenario: Malformed HTS

- **WHEN** a code is punctuation alone or contains seven digits
- **THEN** local validation returns `INVALID_INPUT` before a provider request.
