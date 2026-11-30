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

## D2 — A bulk submit left unanswered is sent again inside the run

What outbound.dev does, read on its side (2026-11-30):

- It keeps the job, running, with a hold on the balance, before it asks
  for the job's start. A start that gets no clear answer still answers
  `202` with the job. A `5xx` can come before the job is kept, after it
  was ended uncharged, or after it is kept and can still run and charge;
  the answer does not say which. A `503` is the exception: it is answered
  only when the start could not be asked for, with no job left running.
- Its `Idempotency-Key` record remembers only a success, and answers it
  again at once. A `4xx`, and a `503`, free the key at once. After any
  other `5xx` the key answers `409` `idempotency_in_progress` until 5
  minutes after the first attempt arrived, and then runs the call again.
- Running the call again does not buy a second job. A job the key
  already started, still running or taken by the data provider, is
  answered before outbound.dev holds for another. Past that, the start of
  the job travels under a second key, made from the organization, the
  request (method, path, body) and the caller's `Idempotency-Key`, and a
  repeat of that start is answered with the job already taken; whichever
  of outbound.dev's two records does not hold it ends uncharged.
- A submit sent again counts against the organization's limit on job
  starts (10 a minute, 200 a day) like a first one, a `409` included. One
  the limit refuses is still answered from its key when the key holds an
  attempt of it: the kept `202`, or `409` while that attempt is unsettled.

So a submit answering `409` `idempotency_in_progress`, `408` or a `5xx`
other than `503`, or lost in transit, may have left a job that runs and
charges. Ending the run there, as data or with a throw, settles nothing
beside it. A host may send a start again (design D34 gives it the run id
for that), but `Engine.run()` calls `start` once and a throw leaves the
run, and the hosted runner starts a provider once too. So the submit is
sent again inside the run, the way a count repeats its request:

- `start` returns `RUNNING` with no job id and `stage: "submit"`.
- `poll`, on that stage, sends the same submit under the same
  `{runId}:submit`. A `202` names the job: it becomes the run's
  `externalRunId`, the stage is dropped, and the poll reads the job from
  there. Another unanswered one, a `429` or a `503` keeps the run waiting.
  Any other answer ends the run as data.
- The first resend comes after a minute, for a `202` that was only lost on
  its way. The rest come 5 minutes apart, the time outbound.dev holds a
  key after a failure, since every one spends a job start of the shared
  limit. That is 8 submits at most in the 30-minute budget, and fewer when
  answers take their time (6 when each runs out its 125 seconds).
- `stop`, on that stage, returns `UNRESOLVED`: there is no job to cancel
  or read, and one may be running. It does not send the submit again,
  which could start a job only to cancel it. A run whose budget ends this
  way times out `UNRESOLVED`.

outbound.dev never answers `408` itself; one from the path in between says
nothing of whether the submit ran, so it is read like a `5xx`. On the first
submit a `503` and any other `4xx`, a `429` included, end the run as data:
it started nothing.

A job read lost in transit holds the run open like one answered `5xx`: a
throw there would end the run with the job running and nobody to settle it.

The doc's request timeout is 130 seconds, the submit's 125 and a margin. A
host may size each start and poll from the doc, since a `requestMs` passed
inside a hook is not visible to it, and a submit cut short at the 30
seconds a read needs would be settled as a timeout beside the job it
started. The job reads and the cancel state their own 30 seconds.

What this does not cover:

- A submit sent again and refused ends the run as data. A `402` (the
  balance, or a key's daily cap) is safe to read that way: outbound.dev
  answers a kept job before it holds for another, so a `402` there means
  the key holds no job that can charge. Until 2026-11-30 it held first,
  and a balance that could not hold twice answered `402` while the first
  job ran. A key revoked between the two answers `401`, which says nothing
  of a job, and no later read could follow one then either.
- A submit that fails the same way every time keeps the run open for its
  whole budget and ends `UNRESOLVED` with no job behind it: the connector
  cannot tell that from a job it was never told of. Such a run spends up
  to 8 of the organization's 200 job starts a day.
- The engine polls once more as the budget ends. A job first named by that
  last submit is cancelled by the timeout's stop, and settles on what it
  had found by then.

The single lookups are left as they were. Each holds, asks and settles
inside its one request and keeps no job behind it, and outbound.dev
documents a `5xx` as charging nothing, so it ends the run as data. An
answer lost in transit fails the run, as on any single-request endpoint
here, and what that call charged (one value at most) is not settled. Their
key serves a host that does send a start again: the repeat is answered
with the first answer at no further charge, the rate limit
notwithstanding, or `409` while the first is still being answered, which
fails the attempt.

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

## D5 — Search rows leave the workspace's own fields behind

Every caller on a broker shares the one outbound.dev workspace behind the
key, and a row could say what that workspace holds: `savedProfile`,
`savedBy`, `linkedinConnectedAccountIds` and
`linkedinInvitationSentAccountIds` on a person, `isSaved` on a company.
outbound.dev removes those five from the rows it returns, at the top level
of each row. `custom_data` is a field of its data provider's company
record, passed through, null on the rows seen.

The three searches drop all six in `output.fromResponse` (one
`utils.json.omit`, interned once across the three). The hosted listing
strips them today, so the connector keeps that guard instead of leaning on
outbound.dev's alone. `omit` is deep, which is wanted here: a company
nested in a person row, and the company a page of its people comes with,
lose them too. None of the six is a filter name, so the `filters` a search
returns, which its next page is asked with, pass through whole.
