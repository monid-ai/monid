# Design: add-connector-leewou

Decision record for the Leewou connector. Leewou has two run shapes on
one host, sync reads and jobs, and bills both by a receipt it states
itself. The entries below are the choices that follow from that, and the
one construct with no precedent in this repo (D5).

## D1 - Scope: sixteen endpoints

Ported: search, report and contacts (sync, billed); audience overlap,
email lookup, reach estimate, purchase intent and brand collaborations
(jobs, billed); lookup and the seven dictionaries (sync, free).

Not ported, and why:

- `/v1/live/*`: raw platform reads, which the catalog already carries.
- `/v1/creators/profile`: a subset of the report. `/v1/creators/report/pdf`
  returns the report as a PDF file.
- Lists, exports, `/v1/account/*`: they read and write the operator's own
  Leewou workspace, shared by every caller of the operator's key.
- `exclude_saved` and `exclude_hidden` on search, as caller inputs: they
  filter against that same shared workspace (D8, D10).

## D2 - The receipt is the evidence, for both run shapes

Leewou states what each request cost:

- a billed sync answer carries `X-Credits-Charged` (free routes carry
  none);
- a finished job carries `credits_charged` in its body.

Both land in one state field, `state.data.creditsCharged`. The sync
relay is the provider's `lifecycle.start`, the cloro pattern. The job
lifecycle writes the same field (D3). Every billed doc is a leaf
`PER_UNIT` in `CREDIT` units consuming 1 Leewou credit each, and the
provider's `usage.evidence` counts the receipt as those units. Its
`usage.consolidate` claims the same number and plucks `credits_charged`
out of a job's output. That is orbit's posture, chosen for the same
reason: a pruned zero claim falls back to the derived fold, so only a
receipt-derived evidence lets a zero receipt settle zero, and Leewou
answers zero often by design:

- a search page with no creators;
- contacts for a creator who lists none;
- a report already bought for the same creator in the last 30 days;
- an email lookup where no email matches;
- a brand search that finds no post;
- a job reused within Leewou's reuse window (D5).

The rates appear only in each endpoint's `usage.estimate`, the pre-run
ceiling, from the published card. A rate change on Leewou's side moves
the settle with it.

The job receipt is read from the body, not the header, because an
idempotent replay (D4) answers `X-Credits-Charged: 0` while its body still
states the job's own charge.

## D3 - One job lifecycle, typed against the untyped core ctx

The five analyses share one contract: a POST that answers with a job,
read back at `GET /v1/jobs/{id}`. `submitJob` and `pollJob` live in
`connectors/leewou/schema/job-lifecycle.ts` and each endpoint names them,
so they intern to one fnTable entry each (heygen `video.ts`, saperly
`call-lifecycle.ts`).

The job endpoints declare no `lifecycle.state`: the provider's schema
resolves for them (endpoint ?? provider). It is one schema for both
shapes, the receipt plus the job-only `reused` flag (D5). The shared fns
are typed against the untyped core ctx so one fn value serves all five
docs, the saperly posture.

## D4 - The submit answers at once, under the run's idempotency key

By default a job POST holds the connection up to 30 seconds waiting for
the result. The submit sends `Prefer: respond-async`, so it answers in
well under a second and the run polls. It also sends
`Idempotency-Key: {runId}:submit` (orbit, D34): a retried start replays
the job the first attempt created instead of paying for a second one.
The two belong together. Leewou answers `409 conflict` to a repeated key
whose first request is still running; with a 30-second hold, a start
retried after a dropped connection would likely land inside it.

If it happens anyway, the run treats every `409 conflict` on the submit
as "still running". Leewou answers `conflict` for a key whose first
request is still running and for a key reused with a different body: one
code, and its docs say to branch on the code. Telling them apart by
`Retry-After` would rest on a header the OpenAPI doesn't document on a
409. The second case can't happen here: the key is the run's own and
every attempt of the run sends the same body. So a 409, like a submit
lost in transit, means a job may exist and be charged that no answer has
named. A gateway's answer on the submit means the same: a 502 or 504
(Leewou never answers either itself), or a 408 or 5xx without Leewou's
`{error: {code}}` envelope, is the proxy in front of Leewou giving up or
losing the connection, which can happen after Leewou accepted the job.
Leewou's own error answer, a 5xx included, is final: Leewou refused the
request, created and charged nothing, and freed the key (its idempotency
record is kept only for answers it completes). It is relayed as data at
once, so a `data_collecting` reaches the agent now rather than after the
re-sends.

The run stays `RUNNING` with `stage: "submit"` and no job id, and the
poll sends the same submit again under the same key until Leewou names
the job or replays its answer (the heygen pattern). This works without
the host retrying a failed start: the OSS `run()` calls `start()` once.
On a re-send, any 408, 409, 429 or 5xx counts as unanswered, Leewou's own
included: a refusal before Leewou checks the key, such as a rate limit,
says nothing about the job an earlier send may have started. Re-sends
wait `Retry-After` (1-60 seconds), else 5 seconds. The 10th re-send
still unanswered settles as zero-billed data (a lost call throws), so a
run sends at most 11 submits: Leewou accepts a submit in about a second,
and a key still "running" by then is stuck. A key that was somehow used
with another body ends the same way, about 50 seconds later than if it
were settled at once.

A re-sent submit's 2xx is settled exactly like the first send's. A job
that comes back finished settles on that answer with its receipt (an
idempotent replay of the run's own job states its charge in the body; 0
when `X-Reused-Job: true`), with no status read: a later read could fail
or answer something else, and must not decide a job that has already
finished. One still processing is named and read after `Retry-After`.
Both fns hold identical copies of that step, because a fn compiles to
standalone source with no module scope to share a helper through; tests
run the same answers through both paths.

The poll follows `Retry-After` (Leewou sends 2 to 15 seconds, clamped to
1-60). A status read lost in transit, or answering 408, 429 or 5xx, says
nothing about the job, which keeps running and is still charged, so the
run keeps polling (15 seconds without `Retry-After`). Throwing instead
would end the run, since `run()` doesn't retry a tick, with the job still
running and nobody to settle it (outbound-dev's batch read does the
same). Any other non-2xx on the read is relayed as data.

## D5 - Reused jobs, and `x-reused-job` in RECORDED_RES_HEADERS

The same request from the same workspace within Leewou's reuse window
(24 hours; 30 minutes for brand searches) is answered with the earlier
job and costs nothing, flagged `X-Reused-Job: true`. A reused job that
has finished says `credits_charged: 0` in the submit's body; the submit
records 0 from the header anyway, so the rule never rests on the body. A
reused job still running is the harder case: the submit
answers 202, and the job body the poll reads states the charge of the
request that started it. On a shared operator key that is a different
caller's request, so settling on it would bill this caller for work it
did not cause.

The submit therefore records `reused: true` and `creditsCharged: 0` in
state when the header is present, and the poll keeps that receipt. The
header is the only signal: `X-Credits-Charged: 0` on the 202 would also
match an idempotent replay of this run's own job (D4), which is charged.

An idempotent replay (D4) repeats `X-Reused-Job`, so a submit re-sent
after its first answer was lost keeps the reuse flag, and the run still
settles zero rather than the charge of the request that started the job.
Leewou added this on its side for this review: before, a replay carried
the first answer's status and body but not its headers.

To replay that chain, `x-reused-job` joins `RECORDED_RES_HEADERS` in
`shared/testing/fixtures.ts`. It is a one-line edit in its own commit,
the same move cloro made for `x-credits-charged`. The header carries a
boolean and no account data.

## D6 - A failed job settles a synthesized error

A job that fails while the run polls answers `200` with `status:
"failed"` and `error: {code, message, details}`. The poll settles it as a
synthesized error (ours/theirs, D12): `httpStatus` is the status Leewou's
error table gives that code when a POST answers it (`not_enough_creators`
422; `creator_not_found`, `not_found`, `report_unavailable` and
`content_unavailable` 404; `data_collecting` and `temporarily_unavailable`
503; anything else 500), `providerHttpStatus` is 200, and the output is
Leewou's own error envelope with the `job_id` added, so the provider's one
`fromError` reads both. The engine zero-bills it, which is what Leewou
charged.

A submit never answers 2xx with a failed job (a job that fails before the
POST answers returns the error itself), so the submit has no such branch.

## D7 - Run budgets from Leewou's job runner

Leewou's job runner tries an overlap, email lookup, reach or brand job
on up to three backends, each with its own budget, before it fails the
job: 4, 3, 2 and 4 minutes. The runs get three budgets plus a minute: 13, 10,
7 and 13 minutes. Purchase intent runs on one backend for up to 45
minutes; its run gets 47. A run that times out would leave a job running
on Leewou's side that is still charged, so the budgets cover the slowest
case. Measured on 2026-12-09: overlap 3 s, reach 5 s, brand
collaborations 6 s, purchase intent about 27 minutes for a 7M-follower
account.

Sync reads keep the provider's 60 s request and 90 s run: search answers
in 1-5 s (up to about 20 s with exclusions) and an uncached report in
4-10 s.

## D8 - Mirrors

Each `schema/inputs.ts` is the OpenAPI 3.1 request, as strict objects:
Leewou refuses unknown fields and query parameters with
`400 invalid_request`. Descriptions are Leewou's own, with "Default: X."
where the spec states a default; there is no `.default()`. Two edits:

- The top-level `exclude_saved` and `exclude_hidden` are left out of
  search (D1); the endpoint sets `exclude_hidden` itself (D10).
- The report's `format` description said "the CreatorReport below",
  pointing at Leewou's response schema; here it says "the complete
  report".

Brand collaborations takes exactly one of `brand` or `creator`: the
binding is a union of two `.required` arms, each `.omit()`-ing the other
field.

A report for a creator analysed for the first time answers
`503 data_collecting` (free, Retry-After about 20 minutes). It is relayed
as the error it is. `Prefer: respond-async` would turn it into a free
`202 preparing`, a success that carries no report.

## D9 - Fixtures

Every chain except eight was recorded live against
`https://api.leewou.com/v1` on 2026-12-09, with `deno task record`, using
brand accounts (`@liquiddeath`, `@redbull`) where a creator was needed.
The provider-error chains for the free endpoints, email lookup and
purchase intent were recorded with a key that does not exist (401). The
purchase-intent chain was minimized from 108 calls to 4.

Private individuals who appear in a recorded answer (a search row, the
posting creators of a brand search, small lookalike accounts in the
report, a lookup row) are pseudonymized; brands and verified public
figures are kept. The recorder scrubbed the one contact email.

Eight chains are synthetic, each built from a recorded one:

- `synthetic-matched` (email lookup): a positive match, shaped on
  Leewou's documented example.
- `synthetic-reused-running` (audience overlap): D5's still-running
  reused job.
- `synthetic-transient` (reach estimate): a 503 on one status read.
- `synthetic-reused-completed-charged` (audience overlap): a reused job
  that comes back finished with a charge in its body (D5).
- `synthetic-submit-in-progress` (audience overlap): a 409 for the run's
  own key still running, then the re-sent submit and the job (D4).
- `synthetic-submit-stuck` (audience overlap): a key still 409 after
  every re-send (D4).
- `synthetic-key-conflict` (audience overlap): a 409 for a key used with
  a different body, re-sent like any 409 (D4).
- `synthetic-submit-replayed-reused` (audience overlap): a re-sent submit
  that Leewou replays as reused (D5).

## D10 - Search turns workspace hiding off

Leewou leaves out of search the creators the calling workspace hid in
its app: `exclude_hidden` defaults to true. Here the calling workspace
is the operator's, shared by every caller, so one creator hidden there
would vanish from everyone's results. Leaving the field out of the
mirror (D8) doesn't turn the default off, so the search endpoint's
`input.toRequest` merges `exclude_hidden: false` into every body.
Callers still can't set it. `exclude_saved` defaults to false and needs
nothing. The search fixtures were recorded with the merge in place, so
their request bodies show what goes on the wire, and a test checks it.
