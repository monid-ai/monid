# Proposal: reject-undeclared-input

## Why

`validateInput` checked `queryParams` and `body` only when an endpoint
declared a schema for them. With no schema it skipped the check, and both
the declarative pipeline (`buildRequest`) and the lifecycle relay
(`utils.request()`) then sent the caller's input to the vendor as-is: on
the connector's account, and outside the estimate. channel3's tasks
carried this as 9.4 ("input in a location a doc does not declare is
forwarded rather than refused").

On main at 5010fdf, 439 of 806 endpoints across 34 providers declared no
`queryParams` schema and forwarded any caller query key, and 6 non-GET
endpoints with no body schema sent a caller body verbatim. Cases that cost
money today:

- Apify's actor-run POST reads `memory`, `timeout`, `maxItems`,
  `maxTotalChargeUsd`, `restartOnError`, `webhooks` and
  `forcePermissionLevel` from the query (issue #259, since fixed for Apify
  alone by #261).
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
  absent, `null` or `{}` does. An empty body is dropped rather than sent,
  so a GET with `null` or `{}` runs instead of failing in fetch. Only
  caller input is checked: query or body a connector builds in
  `input.toRequest` or a lifecycle fn is sent as built. Undeclared
  `pathParams` need no check, since only url placeholders are substituted.
- Engine `0.6.1` → `0.6.3` (`engine/request.ts` is a contract path; input
  validation is neither hook ABI nor doc format, so a patch). `0.6.2` was
  held for #347, but this change merged first: `0.6.2` stays unused and
  #347 takes `0.6.4`.

## Not changed

Connector schemas are untouched. `schema/inputs.ts` stays the faithful
vendor mirror, and any tightening belongs at an endpoint's binding
(AGENT.md, D25). So a declared schema that does not set
`additionalProperties: false` still passes unknown keys to the vendor: 9
query schemas (firecrawl 2, suzanne 1, vaquill 6) and 82 body schemas
(apify 64, firecrawl 6, keenable 5, vaquill 4, exa 2, suzanne 1). The
vendors document no cost-raising parameter missing from those schemas,
and several are open on purpose (actor supersets, firecrawl's open
mirror, exa's v1 `stream`). Whether to close any of them is each
connector's decision.

## Impact

- A caller that sends query keys or a non-empty body to an endpoint that
  never declared them now gets `INVALID_INPUT` instead of a vendor call.
  A lifecycle run started before the change with such input would fail
  its next tick, since every tick validates the same input.
- A `null` or `{}` body on an endpoint with no body schema is no longer
  sent: a GET with one now runs instead of failing with fetch's
  "cannot have body" TypeError.
- channel3's `zNoQuery` becomes the engine default.
