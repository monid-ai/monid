# Design: add-connector-outbound-dev

Decision record for the outbound.dev connector. Precedents: exa and apify
(a dollar pool with pinned lines), contactout (two endpoints on one native
path, each declaring its `endpoint`), hunterio (a lookup billed only on a
find), firecrawl (an endpoint-level lifecycle with a `stop`), cloro (a
response header relayed through `lifecycle.start` into the claim),
contextdev D1 (a dotted hosted slug renamed).

## D1 — The provider is `outbound-dev`; the ten hosted ids are renamed

The hosted catalog serves outbound.dev under its dotted brand slug,
`outbound.dev` (the `context.dev` convention). A provider name here must
match `^[a-z0-9][a-z0-9-]*$` (the folder is the name), so the connector is
`outbound-dev` with `displayName: "outbound.dev"`. Every wire path is
placeholder-free and is the hosted listing's own, so only the provider
half of each id moves:

| hosted | here |
| --- | --- |
| `outbound.dev#people/search` | `outbound-dev#people/search` |
| `outbound.dev#people/count` | `outbound-dev#people/count` |
| `outbound.dev#people/filters` | `outbound-dev#people/filters` |
| `outbound.dev#people/autocomplete` | `outbound-dev#people/autocomplete` |
| `outbound.dev#companies/search` | `outbound-dev#companies/search` |
| `outbound.dev#companies/count` | `outbound-dev#companies/count` |
| `outbound.dev#companies/filters` | `outbound-dev#companies/filters` |
| `outbound.dev#companies/autocomplete` | `outbound-dev#companies/autocomplete` |
| `outbound.dev#companies/resolve` | `outbound-dev#companies/resolve` |
| `outbound.dev#companies/people` | `outbound-dev#companies/people` |

The ids therefore change. Whatever the hosted side keys on the old ids is
re-keyed when this connector replaces the hosted listing; nothing in this
repo reads them. The four contact endpoints are new and have no hosted id.

## D2 — A bulk submit that fails on outbound.dev's side fails the attempt

What outbound.dev does, read on its side (2026-11-29):

- It keeps the job, running, with a hold on the balance, before it asks
  for the job's start. A start that gets no clear answer still answers
  `202` with the job. Only a failure on outbound.dev's own side after the
  job is kept answers `5xx`, and that leaves a job that can still run and
  charge.
- Its `Idempotency-Key` record remembers only a success. A `4xx`, and a
  `503`, free the key at once. After any other `5xx` the key answers `409`
  `idempotency_in_progress` until 5 minutes after the first attempt
  arrived, and then runs the call again.
- Running the call again does not buy a second job. The start of the job
  travels under a second key, made from the organization, the request
  (method, path, body) and the caller's `Idempotency-Key`, and a repeat of
  that start is answered with the job already taken. The retry follows
  that one job, and whichever of outbound.dev's two records does not hold
  it ends uncharged.

So a submit answering `409` `idempotency_in_progress`, `408` or any `5xx`
fails the attempt (retriable), and the retry, under the same
`{runId}:submit`, converges on the one job, charged once. Ending the run
as data there would settle at zero beside a job that may charge.
outbound.dev never answers `408` itself; one from the path in between says
nothing of whether the submit ran, so it is read like a `5xx`. Any other
`4xx` ends the run as data: on a first attempt it started nothing.

What this does not cover. outbound.dev checks its rate limit (10 job
starts a minute for the organization) before it reads the key, and a call
it runs again holds for the job a second time before the start is
repeated. A retry it refuses for either reason (`429`, `402`) ends the run
as data while the job the failed submit left still runs and charges. The
connector cannot tell a retry from a first attempt, so this is
outbound.dev's to close: answer a key's kept job ahead of the limit and
the hold.

The single lookups differ: each holds, asks and settles inside its one
request and keeps no job behind it, and outbound.dev documents a `5xx` as
charging nothing, so it ends the run as data. The limit is read before the
key there too: a retry refused with `429` after a first answer lost in
transit ends the run as data beside that answer's charge.

## D3 — The lookups and the verification claim `X-Charged-Usd`

outbound.dev states each call's charge in the `X-Charged-Usd` response
header, an exact six-decimal dollar amount. The email lookup, the phone
lookup and the verification already send their one request from a
single-shot `lifecycle.start` (for the idempotency key), so that start
keeps the header in lifecycle state and an endpoint-level
`usage.consolidate` claims it (cloro's relay; one `start` and one
`consolidate`, interned once across the three).

- A stated charge wins over the pinned line. A price outbound.dev moves, or
  a `foundBy` value the lines do not know, settles at what was charged with
  `usage.mismatch.derived` beside it, instead of silently on the card.
- A zero prunes to an empty claim, so the derived fold settles: nothing for
  a miss, and for a replayed answer (which outbound.dev marks as charging
  nothing more, `0.000000`) the pinned price of what the first answer
  found. A replay is the one settle a moved price does not flag.
- A missing or malformed header keeps no state, and the fold settles.

The three searches have no lifecycle and no retry to converge, so they stay
on the derived fold over the rows returned. `x-charged-usd` joins
`RECORDED_RES_HEADERS` so a fixture can carry it.

## D4 — A count's first repeat comes early, the rest every 15 seconds

Every repeat of a pending count spends one call of the organization's
count limit (60 a minute), which every caller of the key shares. `pollMs`
stays 5 s, so a count that is ready on its first repeat, as most are,
answers in 5 s; each later pending repeat asks for `pollAfterMs: 15_000`
(orbit's backoff). A repeat outbound.dev refuses (`429`) waits what its
`Retry-After` asks, clamped to 15 to 60 s: a refusal never brings the next
call sooner than any other repeat would. So every wait after the first is
15 s or more, and a count still unfinished when the 3-minute budget ends
has made at most 14 calls (the first request, the repeat at 5 s, eleven
more 15 s apart and a last one as the budget ends), not 37, however its
repeats were answered. A flat 15 s would make 13 and hold every ordinary
count 10 s longer.
