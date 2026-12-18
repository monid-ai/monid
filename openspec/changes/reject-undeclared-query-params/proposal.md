# Proposal: reject-undeclared-query-params

## Why

`validateInput` checked `queryParams` only when an endpoint declared a
schema for them. With no schema it skipped the check, and both the
declarative pipeline (`buildRequest`) and the lifecycle relay
(`utils.request()`) then sent the caller's query to the vendor as-is: on
the connector's account, and outside the estimate, which reads the body.

On main at 5010fdf, 448 of 806 endpoints across 34 providers forwarded an
arbitrary caller query key (439 with no `queryParams` schema, 9 with a
schema that let unknown keys through). Two cases cost money today:

- Apify's actor-run POST reads `memory`, `timeout`, `maxItems`,
  `maxTotalChargeUsd`, `restartOnError`, `webhooks` and
  `forcePermissionLevel` from the query (issue #259).
- vaquill's `us/statutes/section/{act_id}` is priced at 2 credits, and
  `?include=body` returns the section text the 6-credit `/body` endpoint
  sells.

## What Changes

- **The engine refuses undeclared query.** An endpoint that declares no
  `queryParams` schema accepts none: a caller input with any query key
  fails `INVALID_INPUT` before IO. Omitted or empty `queryParams` still
  pass. Only caller input is checked; query a connector builds in
  `input.toRequest` or a lifecycle fn is sent as built.
- **Nine query schemas become strict** (`z.strictObject`), so an unknown
  key fails instead of riding along: firecrawl `batch/scrape/{id}` and
  `crawl/{id}`, suzanne `v1/models/{job_id}/download`, and vaquill
  `us/statutes/divisions`, `section/{act_id}/body`, `/changes`,
  `/cited-by`, `/cross-state` and `/related`.
- Engine `0.6.1` → `0.6.2` (`engine/request.ts` is a contract path; input
  validation is neither hook ABI nor doc format, so a patch).

## Impact

- A caller that sends query keys to an endpoint that never declared them
  now gets `INVALID_INPUT` instead of a vendor call. A lifecycle run
  started before the change with such keys would fail its next tick,
  since every tick validates the same input.
- Connector authors declare the query an endpoint takes, as they already
  do for the body; channel3's `zNoQuery` becomes the engine default.
- Body passthrough (unknown body fields, endpoints with no body schema)
  is out of scope here.
