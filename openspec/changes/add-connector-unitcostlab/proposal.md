# Add the UnitCostLab landed cost connector

## Why

A buyer comparing carrier quotes needs the import duties and entry fees on the
same shipment. A lower ocean freight quote can cost more after harbor fees.
Knowing the largest affordable FOB helps the buyer negotiate before placing an
order.

## Scope

Expose one synchronous POST to UnitCostLab for a single CN or HK origin item
imported into the US. The connector passes through the dated estimate, carrier
comparison, pricing limits and review signals. It uses the existing bearer
preset, per-call rate card and provider error projection.

The provider owns classification, tariff calculations, rounding and cross-field
validation. The Monid engine and public endpoint identity stay unchanged.
Live carrier procurement, binding rulings and paid verification are out of scope.

See the [contract](specs/unitcostlab-connector/spec.md) and [checks](tasks.md).
