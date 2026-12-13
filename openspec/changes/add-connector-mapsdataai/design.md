# Design: mapsdataai connector

## D1: No by-id job endpoints

On the hosted platform every caller shares one MapsData workspace (one
vendor key). The vendor scopes job reads to the workspace, not to the
caller, so `GET /jobs/{id}`, `/jobs/{id}/download` and
`/jobs/{id}/cancel` would let any caller read, download or cancel another
caller's scrape given its id, and `GET /jobs` would list all of them.
Firecrawl exposes its job readers because its `next` cursor makes them
necessary; here the `/jobs` run already returns the deliverable, the link to
its CSV. Only a fresh link, once its 24 hours are over, is lost: that takes a
read of the job by id. `GET /usage` and `GET /clients` describe the
platform's own account rather than the caller's, and are left out for the
same reason. `client_id` is dropped from the body: it routes between clients
of one workspace and can only be wrong here. If ownership-gated reads are
wanted later, the resource lifecycle (D30+) is the mechanism.

## D2: The run returns a link, not the rows

A finished job carries `download_urls`: a signed link to each file MapsData
stores for it, valid 24 hours (`download_urls_expire_at`) and signed again on
every read. The run returns that link and never fetches the file. A scrape can
hold 50,000 rows, which is a file to download and not a JSON answer to read.

A job whose CSV is built but whose link is missing from a read (MapsData could
not sign it right then) stays RUNNING and is read again 10 seconds later, until
the run budget ends. The run is the caller's only way to the link (D1), so
completing without it would bill for a file nobody can reach.

A status read that is lost in transit, or answers 408, 429 or a 5xx, keeps the
run going the same way: the read failed, not the scrape. Ending the run there
would leave the scrape running, and charging, with nobody to settle it.

## D3: What the caller sees of a job

The lifecycle returns the job as MapsData sent it, and billing reads that
(AGENT.md, billing before presentation). `output.fromResponse` on `/jobs` then
drops, from a finished job, a stopped one and a dry run's plan alike:

- every link but `download_urls.csv`. The vendor bills rows with a deliverable
  email, and the emails-only CSV is exactly that set. `csv_all` and `xlsx_all`
  hold the rows the run did not bill;
- `id` and `downloads`: the job's name in the shared workspace (D1), and flags
  for files the caller is not given;
- `total_limit`, `requested_total_limit` and `clamped_to_allowance`, and
  `stop_reason` when it is `plan_limit_reached`: they show how much allowance
  the platform's account has left. Operators read it in a warning instead.

Everything else MapsData sends is passed through. The errors `/jobs`
synthesizes (a failed job, a failed export) carry a code and a message, not the
job.

## D4: `email_count` is the evidence, with no separate claim

`email_count` is the vendor's settle-time billing figure ("the figure your
usage is billed on"), and one email is one CSV row. Evidence counts it, and the
model turns it into leads one for one. A D27 claim would read the same field,
so the two could never differ, and `usage.consolidate` is left out.

A job that counted emails but has no CSV for them, or that names an
`export_error`, is a synthesized 500 with zero usage: the caller never receives
those leads.

## D5: A stop settles what the scrape delivered

MapsData bills a cancelled scrape for the emails it delivered, and finishes the
work in hand before it ends, which can be as many emails as `total_limit`
allows. So `stop` does not just cancel: like outbound.dev's batch, it sends
`POST /jobs/{id}/cancel`, reads the job until it ends, and returns it
COMPLETED. The run settles `email_count` and hands over the CSV link like a
finished one, and a job that delivered nothing settles at zero. A stopped job
that failed, or whose export did, ends as the poll would end it: a 500 with
zero usage.

The engine sets no clock on a stop, only 120 seconds of `utils.sleep`: 24 reads,
5 seconds apart, each call cut at 5 seconds. The cancel is sent again only while
MapsData cannot take it (408, 425, 429, 5xx, or a call lost in transit), and
every round reads the job whatever became of its cancel, the last round
included: only a read settles a job that has ended. A lost call never ends the
stop, because the engine reads a throw as nothing owed. A job that has not
settled by the last read is `UNRESOLVED`: it may still charge.

A run past its 2-hour budget goes through the same `stop`, so it settles the
same way.

## D6: The slug is `mapsdataai`

The folder, the provider name and the four ids use `mapsdataai`: the
vendor's domain, mapsdata.ai, without the dot. The bare `mapsdata` is
ambiguous, because mapsdata.io is a different company with its own connector
proposal, and ids are public API, so this is settled before the first
release. The display name stays "MapsData".

## D7: Errors about the platform's account read as the provider being unavailable

Four MapsData codes are about the one account every caller shares:
`lead_limit_reached` and `org_past_due` (402), `org_cancelled` and
`org_blocked` (403). Relayed as sent, they tell a caller to top up an account
that is not theirs. The provider's `fromError` answers them with
`billing_required` and "The provider is temporarily unavailable. Please try
again later.", and logs the vendor's code as an error. The vendor body is not
kept under `raw`, the one exception to digest-never-hide here, because it
describes the platform's account.

The HTTP status stays the vendor's. `fromError` cannot see it, but it runs only
on a non-2xx, so a job that answered 2xx can never turn into an unbilled error.
`queue_depth_exceeded` (409) is relayed as sent: the caller can retry it.

## D8: `total_limit` stops at 50,000

MapsData refuses a scrape above its per-scrape ceiling. The binding refuses it
first, so the estimate is never sized for a scrape that cannot run, and the
description says to split a larger job. The vendor mirror keeps the field
without the ceiling, because the published schema names no number.
