# Add SALMO public discovery connector

Draft-only connector for three public GET routes under `prediction-markets`:
aggregate proof (`salmo#api/v1/proof`), league catalog (`salmo#api/v1/leagues`),
and developer overview (`salmo#api/v1/overview`).

All endpoints use `UsageModelKind.FREE` (`$0/call`), explicit empty credentials
(`z.strictObject({})`), and a pass-through `auth.inject` hook validated against
the existing compiler and local engine without modifying shared schema or engine.
Hosted Broker/Relay provisioning for empty-schema no-key providers still
requires maintainer confirmation.

Output schemas match SALMO API `schema_version: "1.0"` with additive-safe
passthrough handling and deep removal of all five disallowed raw-quote keys.
No paid/live signal endpoints, pending selections, raw third-party bookmaker
odds, or execution capabilities are exposed.
