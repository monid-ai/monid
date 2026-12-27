# Design: add-connector-jobspipe

Decision record for the JobsPipe connector. Production source:
monid-services `services/shared/providers/adaptors/jobspipe/` and
`openspec/changes/add-jobspipe-provider/` (its D-numbers are cited as
"prod D…"). Precedents: cloro (header receipt kept in lifecycle state),
tako (neutral refusal rewrite in `lifecycle.start`), contextdev D3 (a
vendor-meter claim plucked and stripped), hunterio D25 (no defaults in
union arms), clay D13 (unions), tilion (connector-level `test-support.ts`),
exa (wire-body test), suzanne (no file upload).

## D1 — Ids, names and categories are production's

The first review round of this PR (October 2026) ported 4 endpoints on the
card of the day under `v1/...` ids. Production launched 39 endpoints in
December on a new card. The connector now follows production: the base URL
carries `/v1`, so each id is the vendor path without it (prod D1), which
renames the first round's 4 ids (`jobs/search`, `jobs/agentic-search`,
`companies/{key}`, `stack/scan`) and adds 34. Folders are short names
(`jobs-search`, `company-lookup`, `insights-sources`). displayNames,
summaries and descriptions are production's catalog copy. Leaves: `jobs`,
`company-enrichment`, `compensation` (new: pay percentiles and the salary
benchmark) and `people-enrichment`.

## D2 — 38 endpoints: `from-cv` is left out

`POST /apply/profile/from-cv` uploads a CV as base64 (`{cv: {name, type,
base64}}`), which production builds by fetching a caller's `file_url`. The
connector transport carries text bodies only, and an inline base64 input
is what the suzanne port refused for the same reason. Every other
production endpoint is here, one vendor call per run.

## D3 — Inputs

Each `endpoints/<name>/schema/inputs.ts` mirrors the vendor's OpenAPI
request schema of 2026-12-20 (optionality only, no defaults, strict where
JobsPipe ignores unknown keys). Fragments shared by several endpoints (the
job filters, the page fields, the company key, the insight windows, the
person fields) live in `connectors/jobspipe/schema/common.ts`. The
differences from the vendor are production's (prod D3):

| Field | Where | Why |
|---|---|---|
| `blur_company_data`, `crm_status_or`, `crm_status_not` not offered | search, hiring companies, aggregate, export estimate | Deprecated; the CRM filters read Monid's account-level CRM state, shared by every caller |
| `signal_id` not offered | apply queue | An account-level Signal |
| `type` is `work` only | enrich email items | JobsPipe answers 400 to personal emails |
| `emails` 1 to 25, each 1 to 254 characters | verify | 25 stays inside the 90 s timeout |
| `items` at most 50 | enrich phone | Production's day cap is 50 people |
| `linkedin_url`, `full_name`, `domain` not blank | enrich email, phone | A blank field names no one |
| company page `{key}` matches the vendor's key pattern | company page, summary, changes | JobsPipe answers 400 to anything else |
| `filters` typed with the job filters and strict | agentic search, plan | JobsPipe ignores unknown keys; it keeps the CRM filters out |
| `filters` typed with the job filters plus search's `job_id_or`, `job_ids` and `semantic_query`, strict | apply queue | JobsPipe takes "Any filters POST /v1/jobs/search takes" but a delta cursor and the CRM status filters. Not `max_per_company`: "it is ignored here, and on its own it returns a 400" (JobsPipe, 2026-12-24). `semantic_query` "cannot be combined with `job_id_or` or `job_ids`": as on search, the schema does not enforce it and JobsPipe's 400 is free. Search's paging, ordering and output keys stay out; the queue's own `limit` sits beside `filters` |
| dates are strings | every date filter | Production wraps them for the Temporal payload; a connector input is JSON already |

A `{key}` or `{slug}` of `.` or `..` is refused by the engine
(`substituteUrl`, INVALID_INPUT), the guard production writes per schema.

The vendor's "at least one of" and "exactly one of" rules are unions of
`.required()` arms at the binding (clay D13): people (`q`, `title` or
both), the salary benchmark (`occupation_code` or `title`), the apply
queue (exactly one of `search` or `filters`, each arm `.omit()`-ing the
other). The queue's union is intersected with its fields (dataforseo's
shape), so the fields are checked first and a key refused in `filters` is
reported on `filters`, not as a missing `search`. A rule a schema cannot
state stays in the endpoint's notes.

## D4 — The page limit on the wire is the one the hold reads

Production's paged starts send `limit = pageLimit(caller's limit, vendor
default, 100)` (prod D2), so JobsPipe can never charge more rows than the
hold covers, even if it raises its default page size.

- Search, hiring companies and company search: the binding fills
  `limit` with `.default(25)` (the vendor default), and `toRequest` sends a
  `limit` above 100 as 100 (Growth's `max_results_per_request`; the
  vendor clamps the same way). Layoffs fills its `limit` query parameter
  with `.default(25)`; its schema already caps it at 100.
- People and the apply queue take their limit inside a union arm, where a
  `.default()` never materializes (the validator ignores defaults under
  `anyOf`; hunterio D25). Their `toRequest` sends a missing limit as the
  vendor default (people 10; queue 25, in `search.limit` or the top-level
  `limit`, whichever the body uses), and the estimate reads the same
  number with `??`.

`connectors/jobspipe/test-support.ts` (`sentBody`) captures the wire body
for these tests: replay matches method and URL only.

## D5 — Billing: the receipt settles

ONE pool, `default` ("JobsPipe credits"). The broker card prices a credit
(prod D5: $0.00196 to the caller, $0.00149 at cost, markup 0); every paid
endpoint is `PER_UNIT · RESULT` with `consumes.amount` = the credits of
one unit, from production's rate card:

| Credits per unit | Endpoints |
|---|---|
| 1 per job (a job that names a technology under `include_technologies` is 2) | jobs search |
| 3 per company | hiring companies, company search |
| 1 per notice | layoffs |
| 1 per queued job | apply queue |
| 2 per question the model answers with a draft or a choice | apply answers |
| 25 per work email found, 199 per phone found | enrich email, phone |
| 3 per new verdict | enrich verify |
| 45 per person | enrich people |
| a flat price, a unit of 1 or 0 a call: 20 | agentic search |
| 5 | aggregate, stack scan |
| 3 | company page, changes, lookup, a company's technologies, technologies list, one technology, the 10 insights GETs, salary benchmark |
| 1 | apply form |
| FREE | plan, export estimate, company summary, suggest, resolve, liveness, coverage |

A flat price is a unit of 1 or 0, not `PER_CALL`: `PER_CALL` bills every
successful call, while JobsPipe charges nothing for an answer already paid
this month, a cached answer or an empty one.

- **The receipt** is the first whole number of 0 or more among
  `metadata.credits_charged` (the search family, aggregate, layoffs, and
  the company page, changes, lookup and a company's technologies), a
  top-level `credits_charged` (benchmark, the contact lookups) and the
  `X-Credits-Charged` header (apply form, queue, answers); all three are
  read on every endpoint. The provider's `lifecycle.start`
  keeps a 2xx's header in state (`creditsCharged`, the cloro shape); a
  malformed receipt (a string, a fraction, a negative) is no receipt.
- **`consolidate`** (provider level) claims the receipt on `default`
  (contextdev D3). A FREE doc never claims.
- **`evidence`** (each endpoint) counts the same receipt in its unit:
  credits ÷ the unit's credits, so on search the units are the credits
  themselves. A receipt of 0 is pruned from the claim and the fold counts
  0: the call is free. Without a receipt, the endpoint's documented card
  rule (rows, found contacts, new verdicts' credits, the answers the model
  gave, a found flag or a non-empty list, aggregate's groups included)
  bills, and the 18 endpoints whose answers carry a receipt log a WARN `receipt_missing` (production sets
  `billingAnomaly`). A body that is not an object bills 0 (WARN on those
  18 too).
- **Apply answers without a receipt** counts a `draft` or a `choice`
  ("2 credits per question the model answered with a draft or a choice");
  `human` is free, and nothing bills when `model` is null ("Null when no
  question needed the model"). A response with a model can mix in answers
  settled by rule, which no answer field tells apart, so those count too.
- **Never receipted** (the card rule always decides, no WARN): the 10
  insights GETs (3 when the answer has data), the technologies list and
  one technology, and the stack scan (5 when `detected` is non-empty; a
  cached rescan JobsPipe charges 3 also bills 5, prod D5).
- **Fractions.** `PER_UNIT` folds `ceil(units) × amount`. A receipt that
  is no multiple of the unit price (never seen) still bills exactly the
  receipt, because the claim wins; the fold's mismatch is logged by the
  engine.
- Any non-2xx is zero usage (engine rule).

## D6 — Holds

The estimate is the endpoint's worst case in units, read from the
validated input: the page sent (D4) × the unit on the paged endpoints;
enrich items sent; verify addresses, at most the verdicts `max_credits`
pays for (`floor(max_credits / 3)`: JobsPipe answers
`insufficient_credits` past the cap; production holds `max_credits`
itself, up to 2 credits more); answers' questions; 1 on a flat price.

## D7 — Refusals and rate limits are neutral

The provider's `lifecycle.start` wraps the default relay (the tako
shape; prod D7):

- 401, 402, 403, and a 503 from `/enrich/*` (contact lookups paused on the
  account), answer 503 `{error: "provider_unavailable", message}` with no
  vendor text, the vendor status kept as `providerHttpStatus`, zero usage,
  one ERROR log line (`apiPath`, `providerHttpStatus`). Passed through, a
  401 would read as the caller's own key and a 402 carries checkout links.
  A 503 elsewhere is relayed as data.
- Every 429 answers `{error: "rate_limited", message,
  retry_after_seconds}`: the wait is the body's `retry_after_seconds`
  (when the field is there: rounded up if positive, else 2), else a
  numeric `Retry-After`, else 2. `credits_in_use` (the lookups in flight
  hold the credits left) answers `lookups_busy` and logs a WARN.
- A 2xx `/enrich/email` or `/enrich/phone` whose items JobsPipe refused on
  the account (`insufficient_credits`, or `error` with a `message`) logs
  one ERROR (`refusedItems`); the endpoint's `fromResponse` answers those
  items as a plain `error` without the message. `/enrich/verify` keeps its
  `insufficient_credits`: there it is the caller's own `max_credits`.
- Every other status is relayed as data, zero usage. No `fromError`:
  production relays JobsPipe's `{error, message?}` body as it is.

## D8 — Output

`consolidate` returns the body without the top-level `credits_charged`
and, in `metadata`, without `credits_charged`, `credits_remaining`,
`credits_allowance`, `jobs_already_paid`, `technologies_credits_charged`,
`technologies_already_paid`, `companies_already_paid` and
`notices_already_paid` — on every endpoint, so an endpoint's own
`fromResponse` need not repeat them. Endpoint `fromResponse`s (prod D4):
the export estimate drops `balance`, `stops_at_balance`,
`new_jobs_credits` and `new_jobs_credits_exact`; the work email and phone
items drop `credits`, answer `cached` as `enriched` and a refused item as
a plain `error`; verify items drop `credits` and `cached`; people drops
`cached`. Links to the original posting are kept (JobsPipe Terms §4).
Billing reads the raw answer (evidence and consolidate run before
`fromResponse`).

## D9 — Timeouts

90 s request and run on every endpoint (prod D9): an enrich item answers
`pending` at 45 s, 25 verify addresses take about 55 s, a search query
ends at 28 s.

## D10 — Host settings and other gaps

Production sets these on its host; the connector does not declare them,
and none changes what a successful call bills.

| Production | Here |
|---|---|
| Per-workspace rate limits and the contact lookups' UTC-day caps (phone 50, email 400, people 200, verify 3,300 people; plan 20 a day) in `v1run.jsonc` | Host setting; JobsPipe's own 429s answer neutrally (D7) |
| `workspaceOnly` (no x402 / MPP) | Host setting |
| An output over 256 KB saved as a `data.json` artifact | Host setting; the connector returns the output inline |
| Balance probe `GET /v1/account` | Host setting |
| `tags: verified`; dollar cards, `callerCost` floor, markup 0 | The host's catalog and broker card (a credit is priced there) |

Not host settings, and not here either: `from-cv` (D2);
`billingAnomaly: "receipt_missing"`, which is a WARN log line (the engine
has no anomaly channel); a `Retry-After` given as an HTTP date, which
waits 2 s (no date parsing in a closed-term fn).
