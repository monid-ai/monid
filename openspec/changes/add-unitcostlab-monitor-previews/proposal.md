# Add UnitCostLab one-time snapshot analyses

## Why

A caller who already holds observations can answer a specific monitoring
question with a single request. Separate catalog entries make the input fields
and cost visible before the caller authorizes a paid run.

## Scope

Add six product-specific endpoints to the existing UnitCostLab provider.
Reuse its bearer authentication and USD credit pool. Each endpoint names one
product and sends the authorized, de-identified snapshot to the synchronous
preview route. The provider publishes the [contracts and prices](https://api.unitcostlab.com/v1/monitors).

The existing landed-cost endpoint and provider defaults stay unchanged.
This increment covers no account management, background jobs, subscriptions,
external data collection, billing configuration or engine changes.

See the [examples and price table](../../../connectors/unitcostlab/monitor-previews.md),
[requirements](specs/unitcostlab-connector/spec.md) and [checks](tasks.md).
