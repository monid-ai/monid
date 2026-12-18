# Proposal: reject-undeclared-input

## Why

`validateInput` checked `queryParams` and `body` only when an endpoint
declared a schema for them. With no schema it skipped the check, and both
the declarative pipeline (`buildRequest`) and the lifecycle relay
(`utils.request()`) then sent the caller's input to the vendor as-is: on
the connector's account, and outside the estimate. channel3's tasks
carried this as 9.4 ("input in a location a doc does not declare is
forwarded rather than refused").

On main at 5010fdf, 448 of 806 endpoints across 34 providers forwarded an
arbitrary caller query key (439 with no `queryParams` schema, 9 with a
schema that let unknown keys through), and 6 non-GET endpoints with no
body schema sent a caller body verbatim. Cases that cost money today:

- Apify's actor-run POST reads `memory`, `timeout`, `maxItems`,
  `maxTotalChargeUsd`, `restartOnError`, `webhooks` and
  `forcePermissionLevel` from the query (issue #259).
- vaquill's `us/statutes/section/{act_id}` is priced at 2 credits, and
  `?include=body` returns the section text the 6-credit `/body` endpoint
  sells.
- apollo's `people/match` reads `reveal_phone_number` (8 extra credits for
  a mobile number), `reveal_personal_emails`, `run_waterfall_*` and
  `webhook_url` (results POSTed to a caller-chosen URL) from the body.

## What Changes

- **The engine refuses input in a location the endpoint does not
  declare.** With no `queryParams` schema, any query key fails
  `INVALID_INPUT` before IO; with no `body` schema, any body other than
  absent, `null` or `{}` does. Only caller input is checked: query or body
  a connector builds in `input.toRequest` or a lifecycle fn is sent as
  built. Undeclared `pathParams` need no check, since only url
  placeholders are substituted.
- **Schemas that let unknown keys through by accident become strict**
  (`z.strictObject`):
  - query: firecrawl `batch/scrape/{id}` and `crawl/{id}`, suzanne
    `v1/models/{job_id}/download`, and vaquill `us/statutes/divisions`,
    `section/{act_id}/body`, `/changes`, `/cited-by`, `/cross-state` and
    `/related`;
  - body: vaquill `us/statutes/count`, `resolve`, `search` and
    `sections`, and suzanne `v1/generations/text-to-3d` and
    `photo-to-3d` (whose binding was already `.strict()`).
- Engine `0.6.1` → `0.6.2` (`engine/request.ts` is a contract path; input
  validation is neither hook ABI nor doc format, so a patch).

## Not changed

Four connectors pass unknown body fields on purpose, and keep doing so:
apify (actor inputs accept supersets), keenable (`z.looseObject`), exa (a
v1 payload's `stream` is accepted and stripped in `toRequest`) and
firecrawl (the mirror stays open because the vendor keeps adding scrape
options). Whether any of them should close is a separate decision.

## Impact

- A caller that sends query keys or a body to an endpoint that never
  declared them now gets `INVALID_INPUT` instead of a vendor call. A
  lifecycle run started before the change with such input would fail its
  next tick, since every tick validates the same input.
- A non-empty body on a GET endpoint with no body schema now fails
  `INVALID_INPUT` rather than Deno's `fetch` TypeError at the transport.
- Connector authors declare the query and body an endpoint takes;
  channel3's `zNoQuery` becomes the engine default.
