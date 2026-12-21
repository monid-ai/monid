# Proposal: add-connector-fiber

## Why

Fiber AI (fiber.ai) is a B2B people and company data API built for GTM
agents: live LinkedIn profile and company fetches, person and company
resolution from loose identifiers, reverse email lookup, and contact
reveal. This adds Fiber as a provider: six synchronous endpoints behind
one `x-api-key`, billed in Fiber credits.

Monid also runs Fiber as a native provider in monid-services (MON-1113,
merge requests !1267 and !1294). Its paid dev drill on 2026-12-16 and
2026-12-18 measured how Fiber bills each of these six operations. The
Monid review section below brings the connector in line with those
measurements and with the native endpoints, so both surfaces bill and
answer the same.

## What Changes

- **connectors/fiber**: 6 endpoints against `https://api.fiber.ai/v1`.
  Each def declares `endpoint`, so its id matches the native Monid
  endpoint rather than the Fiber path (design D22 of
  define-endpoint-doc-and-engine):

  | id                           | Fiber path                            | What it does                                     |
  | ---------------------------- | ------------------------------------- | ------------------------------------------------ |
  | `fiber#person/live-profile`  | `/linkedin-live-fetch/profile/single` | live LinkedIn profile                            |
  | `fiber#company/live-profile` | `/linkedin-live-fetch/company/single` | live LinkedIn company page                       |
  | `fiber#person/by-email`      | `/email-to-person/single`             | reverse email lookup                             |
  | `fiber#person/contact-lite`  | `/contact-details/lite`               | Fiber's lowest-priced email / phone reveal       |
  | `fiber#person/match`         | `/kitchen-sink/person`                | resolve a person from any mix of signals         |
  | `fiber#company/match`        | `/kitchen-sink/company`               | resolve a company from name, domain, or LinkedIn |

- **The pool is Fiber credits.** Fiber's dollar price per credit depends
  on the plan, so the conversion stays the broker card's job
  (firecrawl's posture). Pinned amounts are Fiber's platform-default
  card (`OperationPricingV2Schema` in fiber-ai/common, 2026-11), each
  confirmed against Fiber's own usage ledger in Monid's dev drill:
  - live profile and live company lookup: 2 credits per lookup, found or
    not (`PER_UNIT`·`RESULT`, 0 or 1).
  - reverse email lookup: 2 credits per hit. A miss is free
    (`PER_UNIT`·`RESULT`, 0 or 1).
  - lite reveal: 1 credit per requested email type found, plus 2 credits
    for a requested phone found (`COMPOSITE`: `email` 0-2, `phone` 0-1).
  - company match: 2 credits per search that returns at least one
    company, however many come back (`PER_UNIT`·`RESULT`, 0 or 1).
  - person match: 2 credits per person returned, at most `numProfiles`,
    plus 2 more per person when `liveFetch` is set (`COMPOSITE`:
    `lookup`, `live_fetch`).
- **The vendor claim settles.** Every chargeable Fiber 2xx carries
  `chargeInfo.creditsCharged` in whole credits. One provider
  `consolidate` plucks the whole `chargeInfo` node. It is the claim
  (D27), and removing it also keeps `chargeInfo.lowCreditAlert`, which
  reports the shared Monid account's balance, out of caller output. A
  receipt that says Fiber charged nothing (`method` `free` or
  `credits-refunded`, or `creditsCharged: 0`) counts zero on every line,
  because the engine prunes a zero claim and would otherwise settle the
  card.
- **Billing knobs are materialized at the binding** (D25): lite
  `enrichmentType` (work on, personal off, phone off), person match
  `numProfiles` (1) and `liveFetch` (false). These are Fiber's own
  documented defaults.
- **Inputs are strict at the binding.** Fiber reads a body `apiKey`
  before the `x-api-key` header, and the engine forwards the validated
  body as sent, so every binding rejects unknown top-level fields.
- **Account data never reaches the output**: `chargeInfo`,
  `outOfCreditsAlert`, `advice` (it names Fiber routes) and every
  `custom_data` (Fiber organization data).
- **Recorded fixtures** replace the synthetic happy and miss chains;
  error shapes Fiber cannot be made to return on demand stay synthetic.

## Monid review (MON-1113, 2026-12-18)

Changes to the connector as first submitted, each with its reason:

1. **Ids follow the native endpoints** (Monid decision 2026-12-18). One
   name per endpoint across the connector catalog and the hosted API;
   the folders keep Fiber's names.
2. **A live lookup of a profile or company that does not exist bills 2
   credits.** Fiber answers it with HTTP 404 and no receipt, and charges
   2 credits (measured 2026-12-16 and in the dev drill). The engine
   zero-bills every non-2xx, so the connector as submitted paid that
   miss itself (its own follow-up 7.2). An endpoint `lifecycle.start`
   now turns that 404, and only when Fiber's message is its not-found
   message, into HTTP 200 `{output: {found: false, message}}` with
   `providerHttpStatus` 404, billed as one lookup. Monid decided on
   2026-12-17 that callers pay for this miss, as Fiber charges it. Any
   other 404 stays an error.
3. **Company match bills one search.** Fiber's ledger counted one
   `kitchenSinkCompany` operation (2 credits) for a search that returned
   6 companies (dev drill run 16), and its OpenAPI says "2 credits per
   company lookup". The card counted 2 credits per company.
4. **A receipt of zero bills zero**, on all six endpoints (see above).
5. **Strict inputs** (see above).
6. **Error projection keeps the message only.** `fromError` no longer
   returns the raw body (it carried `outOfCreditsAlert`: the balance and
   a top-up link). Fiber's routing 404 (`Route POST:/v1/... not found`)
   becomes `Upstream route not found`. Errors about Monid's own Fiber
   account (out of credits, invalid or limited key) become a neutral
   `provider_unavailable`, like unlimitedscrapers.
7. **`advice` and `custom_data` are dropped** from success output. The
   one thing `advice` told a caller, that a live answer came from
   Fiber's saved copy, becomes `servedFromCache` on a found live
   profile or company (true when the receipt says Fiber charged
   nothing).
8. **Person match accepts `crunchbaseSlug`**, the fourth profile
   identifier in Fiber's KitchenSinkProfile docs.
9. **Lite reveal takes only the three fastest `patience` levels**
   (MINIMUM, LOW, MEDIUM), so a call stays synchronous, and counts only
   the contact kinds it asked for that came back with a value.
10. **Copy matches the measured behavior**: no "a miss costs nothing" on
    the live lookups; a reverse lookup that Fiber rejects costs nothing
    and comes back with Fiber's reason, in either of the two shapes
    measured in December 2026: a disposable or anonymous domain answers
    HTTP 200 with an empty `data` and a `rejection` (`reason`,
    `message`), and an address Fiber cannot resolve to a person (a junk
    username) answers HTTP 404 with the reason; no note tells the caller
    what Fiber bills Monid.

### Review round 2 (PR #278, 2026-12-21)

11. **A live-lookup miss keeps Fiber's receipt.** The not-found 404 is
    answered without a receipt today, so it bills 2 credits; if it ever
    carries `chargeInfo`, the completed output keeps it, so the claim
    and the zero-receipt rule apply (a free receipt bills 0). Monid's
    native endpoint already keeps it.
12. **`isCached404` is explained** in both live-lookup descriptions:
    LinkedIn no longer has the profile or company, and Fiber returned its
    saved copy, which may be out of date.
13. **Happy tests compare the whole caller output** with the recorded
    body minus `chargeInfo`, `advice` and every `custom_data` (plus
    `servedFromCache` on the live lookups), as the repo's sync-endpoint
    test bar asks.
14. **Repeated synthetic chains move to the provider level.** The
    rate-limited 429 (company match, live company lookup) and the
    opted-out 410 (reverse email lookup, person match) were the same
    response saved twice; each is now one chain in
    `connectors/fiber/fixtures/` whose url is `{{request.url}}`
    (fixture strategy v2), so both endpoints replay the same file. The
    other fixtures stay in `endpoints/<e>/fixtures/`: each serves one
    endpoint only, so moving it would change only its path.

## Capabilities

- `fiber-connector`.

## Non-goals

- **People search and company search** (`/people-search`,
  `/company-search`): Fiber's most-used paid endpoints, but the filter
  object is large (dozens of nested filters plus exclusion lists). It
  needs its own mirror, so it gets its own change.
- **The full contact-reveal waterfall** (`/contact-details/single`,
  exhaustive, turbo, premium phone): many tiers and operations per
  call. The lite reveal is the agent-friendly entry point.
- **Async and batch surfaces** (audiences, batch live enrich, batch
  contact details, saved searches, trackers): they hold state on
  Fiber's side.
- **Lite reveal's `company` override**: a nested company-identifier
  union that only re-routes mismatched work emails. Absent means Fiber
  uses the person's own current company.
- **Lite reveal's slower `patience` levels** (HIGH, EXTREME, MAXIMUM):
  Fiber documents up to about two minutes; they wait for an async
  variant.
- **Account endpoints** (`get-org-credits`, `rate-limits`, top-ups):
  hosted concerns, never catalog endpoints.
- **Nullable mirrors of the other optional person-match filters**
  (CodeRabbit's `personName: null` note): a caller omits the field
  instead of sending null.

## Impact

New connector tree only, plus six ids in `connectors/ids.lock.json`. No
`categories.ts` change (`people-enrichment`, `company-enrichment`, and
`linkedin` exist). No engine bump, no new `Unit`, no new preset, no
hook-ABI change: the two live endpoints use the existing
`lifecycle.start` hook synchronously, like dataforseo.
