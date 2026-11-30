# Proposal: add-connector-outbound-dev

## Why

outbound.dev is B2B lead data for agents. It is already on the hosted
catalog with ten search endpoints; this change brings it into the connector
standard and adds the four contact endpoints the hosted listing does not
have, so an agent doing outbound work can walk the whole path with one
provider: size a market for free, list the people or companies in it, then
pay only for the contact details it actually finds.

- **Unmasked search, per record.** People search, company search and the
  people at one company return full names, titles and LinkedIn URLs with no
  reveal step, at $0.001 per record returned. An empty page is free.
- **Free sizing and vocabularies.** Both counts, the accepted values of
  every filter, suggestions for the free-text filters, and a company
  resolver cost nothing.
- **Contact details charged on find.** A work email is $0.02 and a phone
  number $0.05 when outbound.dev's own data finds them, a miss is free, and
  an email verification is $0.01 per verdict with `unknown` free. A bulk
  job does the same for up to 100 people.

It fits the standard without stretching it: one base URL, one Bearer key, a
published OpenAPI document (`https://api.outbound.dev/openapi.json`) and
dollar prices published at `docs.outbound.dev/billing` and `GET /v1/prices`.

## What Changes

- **connectors/outbound-dev**: 14 endpoints against
  `https://api.outbound.dev/v1`, `presets.auth.bearer()`, one credit pool
  (US dollars), a provider-level `output.fromError`, and no provider
  lifecycle.
  - 11 answer in one request: the three searches, the two filter-value
    reads, the two suggestion reads, the company resolver, the email and
    phone lookups, email verification.
  - 3 are async, each with its own lifecycle. Each count answers
    `202 pending` with the filters it is counting, and the same request
    answers `200 ready` once counted. The bulk enrichment answers `202`
    with a job and is read back from `GET /v1/jobs/{jobId}` until its
    status leaves `running`. The job read is not a catalog endpoint: the
    engine drives every poll inside the run.
- **The ten existing ids are renamed (design D1).** The hosted catalog
  serves them under the dotted slug `outbound.dev`
  (`outbound.dev#people/search`). A provider name here cannot carry a dot,
  so the provider is `outbound-dev` and each id becomes
  `outbound-dev#<path>`, with the hosted listing's own path: `people/search`,
  `people/count`, `people/filters`, `people/autocomplete`,
  `companies/search`, `companies/count`, `companies/filters`,
  `companies/autocomplete`, `companies/resolve`, `companies/people`.
  Whatever the hosted side keys on the old ids is re-keyed when this goes
  live.
- **Four new ids.** `#people/enrich/email`, `#people/enrich/phone`,
  `#people/enrich/batch` and `#emails/verify`. The email and phone lookups
  are one native route (`POST /people/enrich`, told apart by `find`), so
  each declares its own `endpoint` (contactout's twins). The email one
  sends no `find` (the route's default); the phone one's `toRequest` states
  `find: "phone"`.
- **The pool is dollars, and every billed endpoint pins its lines** (price
  list 2026-11-26):
  - searches: leaf `PER_UNIT` in `RESULT` at 0.001, evidence counting the
    rows in `data`, estimate the page size.
  - the lookups: `COMPOSITE` of two metered lines, by who found the value
    (`email_found_package` 0.02 and `email_found_waterfall` 0.05;
    `phone_found_package` 0.05 and `phone_found_waterfall` 0.10). The
    evidence reads `found.<kind>.foundBy`: `found` holds exactly what the
    call was charged for, so a miss counts zero.
  - verification: leaf `PER_UNIT` in `RESULT` at 0.01, counting a `valid`,
    `invalid` or `risky` verdict and not `unknown`.
  - the bulk job: `COMPOSITE` of the four lookup lines. The evidence reads
    the job's own `units`, and an endpoint-level `usage.consolidate` claims
    the job's `chargedUsd` and lifts it out of the payload. A job
    outbound.dev ended at no charge counts nothing, whatever `units` it
    still lists: the engine prunes a zero claim, and the fold over those
    units would otherwise bill.
  - counts, filter values, suggestions and the resolver: `FREE`.
- **The lookups and the verification claim the stated charge (design
  D3).** outbound.dev states each call's charge in the `X-Charged-Usd`
  response header. The single-shot start those three endpoints already
  have keeps it in lifecycle state, and an endpoint-level
  `usage.consolidate` claims it (cloro's relay). A price outbound.dev
  moves, or a `foundBy` value the lines do not know, then settles at what
  was charged with `usage.mismatch.derived` beside it. A zero (a miss, or
  a replayed answer, which states no charge of its own) is pruned, and a
  missing or malformed header keeps no state, so the derived fold settles.
  The three searches have no lifecycle and stay on the fold. The line ids
  are outbound.dev's own price items, so the fold is re-derivable from
  `GET /v1/prices`.
- **Retries converge.** The email lookup, the phone lookup and the
  verification go through a single-shot `lifecycle.start` (one shared fn)
  that sends `Idempotency-Key: {runId}:call`, and the bulk submit sends
  `{runId}:submit`: outbound.dev binds the key to the body and answers a
  repeat with the first answer, so a call sent twice never pays twice.
  outbound.dev starts a bulk job inside the submit and can take two minutes
  over it, so the submit waits that long. A lookup or a verification that
  meets its own earlier attempt still being answered (`409
  idempotency_in_progress`) fails the attempt instead of settling at zero
  beside a call that may yet charge.
- **An unanswered bulk submit is sent again inside the run (design D2).**
  outbound.dev keeps the job, with its hold, before it asks for the start,
  so a submit that fails on its side (`408`, a `5xx` other than `503`), is
  lost in transit or answers `409 idempotency_in_progress` may have left a
  job that runs and charges, and `Engine.run()` sends a start once. The
  run stays open with no job id, and the poll sends the same submit under
  the same key: a kept `202` is answered again at once, and after a
  failure the key answers `409` until 5 minutes after the first attempt
  arrived and then runs the call again, the start of the job travelling
  under a key made from this one, so the answer names the one job instead
  of buying a second. The first resend comes after a minute and the rest 5
  minutes apart, 8 submits at most in the 30-minute budget, since each
  spends a job start of the organization's limit; a `429` on one waits
  too. A run stopped, or out of budget, before a job is named is
  `UNRESOLVED`. Any other answer ends the run as data, a first `503`
  included: it started nothing. A resend refused for the balance (`402`)
  is safe to read that way, since outbound.dev answers a key's kept job
  before it holds for another. The doc's request timeout is 130 seconds,
  so a host that sizes each start and poll from the doc does not cut a
  submit short; the job reads and the cancel ask for 30.
- **Held runs and a cancelling stop.** A count repeat or a job read
  answering `429` (and, for the job, `408`, any `5xx` or a read lost in
  transit) holds the run open, on `Retry-After` when there is one. `lifecycle.stop` posts `/v1/jobs/{jobId}/cancel`, again
  while outbound.dev refuses it, and watches the job wind down for up to
  105 seconds, so the values it found before the stop settle instead of
  being left unaccounted for. A stop call that fails in transit is caught
  and the watch goes on; a job still running or unread at the end is
  `UNRESOLVED`, never a throw, which the engine would read as nothing owed.
- **Counts keep little state.** A `filters` count repeats its own request,
  as outbound.dev documents, and keeps none. A `query` count repeats with
  the `filters` its first answer returned, never the `query`, and carries
  that answer's `unresolvedCriteria` and `closestCompanyMatches` to the
  last. The two counts share one `start` and one `poll`.
- **Counts repeat sparingly (design D4).** Every repeat spends a call of
  the organization's count limit (60 a minute), shared by every caller of
  the key. The first repeat comes after 5 seconds, when most counts are
  ready, and each later one after 15 or more: a repeat outbound.dev
  refuses waits what `Retry-After` asks, never under 15. A count still
  unfinished when the 3-minute budget ends has made at most 14 calls, not
  37.
- **Inputs mirror the published OpenAPI.** Bodies are strict like the API;
  the four query schemas are stricter than it on one point, refusing an
  unknown key the API would drop unread. Search filters stay the open
  object outbound.dev publishes; the two filter-value endpoints serve the
  vocabulary. "Exactly one of `query` or `filters`" on the counts, "at
  least one identifier" on a company, and the one way a person may be named
  are unions of required arms.
- **Timeouts follow outbound.dev's own.** It waits up to two minutes on its
  data provider and still charges a call the caller gave up on, so a
  request gets 125 seconds.
- **Broker-shaped choices.** `savedSearchId`, `savedSearchName` and
  `personId` are not exposed, and `personId` is dropped from enrichment
  answers: each names a record in the outbound.dev workspace that holds the
  key, one workspace shared by every caller on a broker. For the same
  reason the three searches drop six fields from every row that describe
  that workspace and not the record (`savedProfile`, `savedBy`,
  `linkedinConnectedAccountIds`, `linkedinInvitationSentAccountIds`,
  `isSaved`, `custom_data`; design D5).
- 34 synthetic fixture chains and 91 replay and wire tests, plus a gated
  live test per endpoint.

## Capabilities

- `outbound-dev-connector`.

## Non-goals

- **Workspace surfaces are held back**: saved searches, lists, folders,
  campaigns, sending accounts, conversations and knowledge hubs read and
  write the one outbound.dev workspace that holds the key. So do
  `POST /companies/search/save` and `POST /lists/{listId}/enrich`.
- **Account reads are held back**: `/me`, `/wallet`, `/usage`, `/limits`,
  `/requests` and `/prices` describe the platform's own key.
- No new category leaf: `people-enrichment` and `company-enrichment` exist.
- No new `Unit`, preset, hook or compiler change, and no engine bump.

## Impact

New connector tree. `connectors/ids.lock.json` gains the 14 ids, and
`RECORDED_RES_HEADERS` in `shared/testing/fixtures.ts` gains
`x-charged-usd`, so a fixture can carry the charge header. Every
fixture carries the `synthetic-` prefix: they are shaped on outbound.dev's
published OpenAPI document and its production request validators, and are
to be replaced by recordings once the platform's key is used with
`deno task record`. An enrichment saves the person, with what was found, as
a contact in the workspace that holds the key. outbound.dev's rate limits
count per organization, so every caller of the platform's key shares them,
and each count repeat spends one count call.
