# Proposal: add-connector-vaquill

## Why

Agents get US law wrong in a specific, expensive way: they recall a statute
from training data, cite it confidently, and have no way to check whether
the section still says that, or ever did. The fix is not a better model, it
is a lookup against primary law with a citation attached.

Vaquill is that lookup. It serves US primary law from official government
publishers only: the United States Code, the Code of Federal Regulations,
all 50 state statutory codes plus DC and Puerto Rico, state administrative
codes, court rules, constitutions, the Federal Register, agency guidance and
executive actions. Beyond search, it resolves a Bluebook citation to the
section it names, reconstructs a section's text as it stood on a past date,
and answers the questions that make a section usable rather than merely
findable: what cites it, what terms govern it, what sits either side of it,
what has changed on it, and what the equivalent provision says in other
states.

There is no legal leaf in the catalog today, and nothing under any existing
leaf answers "what does 42 U.S.C. 1983 say today, and did it say that in
2019".

Mechanically it is an easy fit: one base URL, bearer auth, thirteen
synchronous endpoints, and a `creditsConsumed` receipt on every billable
response. Nothing here needs a new engine capability.

## What Changes

- **connectors/vaquill**: 13 sync endpoints against
  `https://api.vaquill.ai/api/v1`, bearer auth, all inheriting the
  provider's credit pool and its vendor-meter `usage.consolidate`, except
  `#resolve`, which bills its own count (below).
  - 4 POST: `/us/statutes/search`, `/us/statutes/sections`,
    `/us/statutes/resolve`, `/us/statutes/count`.
  - 9 GET: `/us/statutes/coverage`, `/us/statutes/divisions`, and the seven
    `section/{act_id}` reads (`body`, `related`, `changes`, `cited-by`,
    `definitions`, `cross-state`, and the bare metadata lookup).
- **Identities are the vendor's own paths**, `{act_id}` placeholder
  included, so what an agent calls is what Vaquill documents. Folder names
  are organisational only.
- **Faithful mirrors, no wire layer.** Each `schema/inputs.ts` mirrors its
  published OpenAPI schema with optionality only, including the 39-value
  `corpusType` vocabulary, the 214 publisher `source` slugs and the 176
  response `fields`, as strict objects so an option Vaquill does not offer
  is refused rather than forwarded. No endpoint declares `input.toRequest`
  and none declares `output.fromResponse`: the validated input IS the wire
  request, and the vendor's body IS the output, less the
  `creditsConsumed` receipt (top level, and under `meta` on `#coverage`).
- **Vaquill's receipt is the bill.** Every billable response carries
  `creditsConsumed`, and the provider consolidate claims it, so the caller
  pays what Vaquill took, as monid-services prod does. An empty answer
  Vaquill charges for is billed (an empty search page, an empty change
  poll, a body outside the held editions); one it refunds with
  `creditsConsumed: 0` is free (an empty count, browse level, cited-by,
  definitions, cross-state or related answer, and a body with no text on the
  date asked). A response that reports 0, or no receipt at all, bills
  nothing: every endpoint counts nothing unless the receipt is above 0, as
  prod bills zero units at $0. Behind that gate, endpoints whose answer can
  come back empty count the answer, 1 or 0, rather than a flat call: that
  count is what the `mismatch` log compares the receipt against.
- **The two batch endpoints bill on different bases, and both were measured
  rather than assumed.** `#sections` bills per section RETURNED (one good id
  and one junk id billed one section, not two). Vaquill bills `#resolve` per
  citation SUBMITTED, miss included (one resolvable and one nonsense
  citation billed both with `resolvedCount: 1`); the endpoint declines that
  claim and bills `resolvedCount`, 1 credit each, and nothing when Vaquill's
  receipt is 0 or absent, as prod does.
- **`#search` is a composite**: 2 for the ranked search plus a 2-credit
  body line for each hit that returns text under `includeBody`. Its
  estimate promises against `limit`, which is the only body count a
  pre-run hook can read; the settle counts rows whose text actually
  arrived.
- **A citation in place of an `actId`** (on the seven `section/{act_id}`
  reads and in `#sections`) costs 1 credit on top for Vaquill's lookup,
  kept even when the rest of the call is free, as long as Vaquill charged
  it; `#sections` does not bill
  the lookup for a citation it returns in `notFound`. `#section/{act_id}`
  takes `include=body`, 1 credit on top.
- **Prices follow Vaquill's card of 2026-12-22**, after its 2026-12-17 price
  cut (prod: monid-services !1379): search 2 + 2 per body, section 1 (+1
  body), sections 1 per section + 1 per body, body 2, resolve 1 per
  resolved citation, related 2, cited-by 2, definitions 2, cross-state 2,
  changes 1, count 1, divisions 1, coverage free, a citation lookup 1.
  Fixtures recorded before the cut keep their old receipts; the tests pin
  today's card through the derived fold (`mismatch.derived`).
- Real recorded fixtures, 43 chains, including the refund recordings, the
  charged empty answers and a real 401 per request shape.

## Capabilities

- `vaquill-connector`.

## Non-goals

- **The Law Change Alerts surface is not ported** (`/boards`, `/watches`
  and the watch reads). Those routes are per-key STATE, and a broker
  authenticates every caller with one credential: `GET /watches` would show
  each agent every other agent's watches, and `DELETE` would let them remove
  each other's. That is a tenancy problem to solve on Vaquill's side, not
  something a connector can paper over. It should arrive as its own change
  once the routes are scoped per caller.
- **The single-citation `GET /us/statutes/resolve` is not ported.** It
  shares a path with the batch `POST`, two endpoints cannot share one
  identity, and the batch form takes one citation at the same per-citation
  price.
- **Three deprecated discovery endpoints are not ported** (`/states`,
  `/laws`, `/codes`). Vaquill hides them from its own OpenAPI document and
  supersedes them with `/coverage` and `/divisions`, both of which are here.
- **Workspace gating and per-workspace rate limits are not ported.** Prod
  limits the resolver to a shared 600 citations a minute and 3000 a day,
  and the free `#coverage` to 60 calls a minute, and offers the resolver and
  the free endpoints to workspaces only. This framework has no such
  concept; Vaquill's own limits still apply.
- No dollar conversion in the doc. The pool is Vaquill credits, published at
  $0.01 each; the conversion stays the broker card's job.

## Impact

New connector tree plus one `connectors/categories.ts` leaf,
`legal-research`. The catalog has no legal leaf today. No new `Unit`, no
new preset, no new hook, no compiler or engine change, and
`deno task version:check` is clean.
