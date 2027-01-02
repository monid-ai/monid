# UnitCostLab snapshot analyses

## ADDED Requirements

### Requirement: Product-specific analysis

Each ID under `unitcostlab#v1/monitors/` in the
[price table](../../../../../connectors/unitcostlab/monitor-previews.md) SHALL
bind a single product to POST `/v1/monitors/preview` on the existing provider.
The connector SHALL perform no polling, collection, job creation, report lookup
or account management.

#### Scenario: Authorized snapshot

- **WHEN** an authorized caller supplies `authorized_deidentified: true` and a
  structurally valid snapshot in `input`
- **THEN** the engine sends one bearer-authenticated request containing only
  the fixed product and input, with an idempotency key based on the host run ID.

#### Scenario: Missing consent or invalid input

- **WHEN** the flag is missing or false, the caller supplies a product override,
  or the snapshot fails the endpoint schema
- **THEN** validation returns `INVALID_INPUT` before a request is sent.

### Requirement: Price and privacy

The connector SHALL quote one successful call in the existing USD credit pool.
The engine SHALL settle provider `cent_v2` receipts at $0.01 per credit, preserve
the derived price on mismatch, and remove the account balance from every result.

#### Scenario: Successful analysis

- **WHEN** the provider returns an analysis with a receipt
- **THEN** the report and coverage remain available, usage includes one CALL
  and the receipt determines the dollar debit.

#### Scenario: Failed request

- **WHEN** the provider rejects validation, authentication, insufficient
  credit or a repeated idempotency key
- **THEN** usage and evidence are empty and the error includes the provider
  code without disclosing the account balance.
