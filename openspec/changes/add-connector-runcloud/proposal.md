# Proposal: add-connector-runcloud

## Why

Agents that build or test mobile apps have nothing in the catalog that can run
one. run.cloud hosts real iOS simulators and Android emulators behind a plain
REST API: start a device, drive it with taps, swipes, keys and text, read its
screen as an accessibility tree, read its logs, stop it. That is the loop an
agent needs to smoke-test an app, reproduce a bug report, or check a flow end
to end, with no Mac and no emulator on its own machine.

It is the second resource-backed provider after saperly, and the first whose
resource is metered by time rather than rented: a session costs $0.02 per
active minute (https://run.cloud/pricing), metered per second from create until
release or timeout. The resource model already expresses that as an estimated
line with a reconciler, so the port needs no engine change.

The same API key also runs Linux microVM sandboxes
(`/run-cloud/sandboxes`, https://docs.run.cloud/sandboxes): create an isolated
Ubuntu machine, run commands in it, write and read files, destroy it. That is
what an agent needs to run code it wrote, build and test a project, or try a
tool away from the caller's machine. A sandbox is the provider's second owned
resource, `runcloud/sandbox`, billed per second for the CPU and memory it
reserves. One provider holds both products, because they share one host and
one credential.

## What Changes

- **connectors/runcloud**: provider `runcloud` against `https://api.run.cloud`,
  bearer auth (`RUNCLOUD_CREDENTIALS_API_KEY`, alias `RUNCLOUD_API_KEY`), and a
  provider-level projection on both output slots that deep-strips the pooled
  account's `orgId` and the fleet's `leaseId` / `device` / `hostId`, and the
  sandbox payload's `org_id` / `host_id` / `placement_class` /
  `fleet_group`.
- **Resource `runcloud/simulator-session`**: data `{platform}`; a DAY clock
  (a session lives at most 195 minutes, so it never crosses a period); one
  ESTIMATED line `active-time` priced at $0.02 per MINUTE; `reconcileUsage`
  re-derives run.cloud's own bill from the session payload, which carries every
  input of it (`createdAt`, `releasedAt`, `leaseId`): floor of the billable
  seconds at $0.02/60, zero for a session that never got a device.
  `lifecycle.verify` reads the session; `lifecycle.release` is an idempotent
  `DELETE` that settles a pending release by re-reading.
- **11 endpoints, all FREE** (the session's time is the whole cost):
  - `/start-session` PROVISIONS (lifecycle start sends
    `Idempotency-Key: {runId}:start`, so a retried activity gets the same
    session back); short by default: 5 minutes idle, 30 minutes total, and an
    idle timeout of `none` is refused at the binding.
  - `/stop-session` RELEASES and issues the `DELETE` itself: unlike a prepaid
    number, a session meters until released, so the meter must stop in the run.
  - `/tap`, `/swipe`, `/type-text`, `/press-key`, `/press-button`, `/open-url`
    USE the session (each success marks a reconcile tick). The five
    interactions share the vendor route `.../interactions` and stamp their own
    `action` in toRequest.
  - `/get-session`, `/read-screen`, `/device-logs` READ it. `/read-screen`
    flattens the accessibility tree in screen order, skips textless
    containers, caps at 400 elements and adds each element's normalized
    `center`, ready for `/tap`.
- **Category leaf `mobile-simulators`**: no existing leaf names devices;
  `agentic-phone` is telephony.
- **Resource `runcloud/sandbox`**: data is what the running sandbox read
  returned (`image`, `name`, `createdAt`, `milliCpu`, `memMb`,
  `timeoutSeconds`, `tags`, each optional); a DAY clock; two ESTIMATED lines,
  each priced per SECOND for ONE unit and named for it: `vcpu` at $0.00000246
  (per vCPU-second) and `memory-gib` at $0.00000083175 (per GiB-second)
  (https://run.cloud/pricing, read 2026-11-30: $0.00000492 per physical
  core-second, two vCPUs to a core, and $0.00000083175 per GiB-second; use
  above the reservation bills at the same rates). A sandbox reserving n vCPUs
  and m GiB draws n and m times those amounts. Each line's `reconcileUsage`
  reads run.cloud's own per-sandbox cost record
  (`GET /run-cloud/sandboxes/{id}/cost`, nanodollars per meter): `vcpu` sums
  the `cpu` and `cpu_burst` meters, `memory-gib` reads `memory`. The record
  holds one lifetime total, and a sandbox can live into a later period
  (run.cloud's timeout counts only running time, and a paused or interrupted
  sandbox never times out). So a final record is charged once: a period the
  sandbox ended before reads zero, a full-period boundary settle whose period
  ends at or before `endedAt` reads zero (the next period charges it, and the
  host still reads that period because it still holds the sandbox), and every
  other reading charges the whole total. That includes the release tail
  whatever its cutoff, because run.cloud sets `endedAt` when it confirms the
  destroy, which can be after the period end (a release near the boundary,
  an unreachable host, clock skew). A reading
  throws (the host settles later) on any non-2xx other than the
  ended-sandbox 404, on a record still `accruing` for an ended sandbox (it is
  `final` within about 10 minutes), and on an unknown state.
  A dead host can hold a record `accruing` until run.cloud reaps the sandbox;
  the reading throws ("settle late") for that long, so the host should alarm
  on a long-deferred settle (records stay readable for 30 days).
  `lifecycle.verify` follows run.cloud: pending, starting, building_image,
  running, resuming, pausing and paused are active (releasing a paused
  sandbox would destroy it); stopped, interrupted, archived, destroying,
  destroyed and failed are inactive (release then destroys it); 404 is
  inactive; an unknown state throws. Window timestamps may omit seconds.
  `lifecycle.release` is an idempotent `DELETE` (2xx or 404 is released,
  anything else is settled by a re-read); a `cost` view reads the record
  live.
- **7 sandbox endpoints, all FREE** (the reservation is the whole cost):
  - `/create-sandbox` PROVISIONS, asynchronously, so a sandbox that exists
    always ends up owned or destroyed. Every create carries the reserved tag
    `monid.run=<runId>` (callers cannot use `monid.` keys; outputs and the
    stored record never show it; a run id over 256 characters, which
    run.cloud cannot tag, fails before any call). The start first lists by
    that tag, so a retry of an uncertain start continues with the sandbox
    its earlier attempt made, with no second create and no workspace
    bound. A list that is not a 2xx with an `items` array decides nothing
    and fails the attempt. Otherwise the start sends `wait: false` under
    `Idempotency-Key: {runId}:create`, so run.cloud answers at once and the
    API edge's ~125 s request limit never cuts an admitted create. An
    uncertain answer (401, 403, 408, a rate-limit 429, 409
    `sandbox_create_in_progress`, any 5xx such as the edge's 524, a lost
    call, or a 2xx without an id) fails the attempt; the retry finds the
    sandbox by its run tag or the key. A refusal (402, the account-limit
    429, any other 4xx, and the workspace bound) settles only after a
    second list by the run tag finds nothing of this run left, or after
    every sandbox it finds is destroyed and a fresh read confirms it;
    otherwise the attempt fails. run.cloud writes the tag in the same
    transaction as its ownership row, so a list during an earlier
    attempt's in-flight create can miss it; that case is left to the
    stop, the sandbox's own lifetime, and the host or ops sweep below.
    Only an input error (400, 413, 422) passes run.cloud's `error` and
    `code` through. A 402 or 429 about the shared account's limits, and a
    full fleet's 409 (its message names hosts and their health), answer
    `capacity_unavailable`; any other refusal answers a generic
    `create_refused`. The
    poll reads the sandbox until it runs and completes with that read (it
    carries the tags). A read without a state (any non-2xx, a 404, a body
    with no `state`, a lost call) decides nothing and is read again. A
    sandbox that ends instead of running, including a key replay of a
    sandbox that has already ended, is destroyed, and the run settles only
    when a fresh read shows it destroying, destroyed or failed; a DELETE
    answer alone is no confirmation. When the run's time is up (30
    minutes, which also bounds an image build), stop destroys the pending
    sandbox, or with no id from the start destroys what the run tag finds
    (it never POSTs the key again), confirming each by a fresh read, or
    answers UNRESOLVED. An UNRESOLVED stop (including a run-tag list it
    cannot read) can leave a sandbox, so the host must alarm on it. A host
    or ops sweep can destroy any `monid.run`-tagged sandbox that no
    workspace owns. A repeated provision of a live sandbox is an upsert
    keyed by `(resource, externalId)` on the host.
    Before a create the start refuses more than 32 tags and holds each
    workspace to 10 owned sandboxes and 16 reserved vCPUs (the run.cloud
    account behind the provider serves every workspace). This is a soft
    limit: it counts provisioned rows, so creates sent at the same time can
    pass it together; strict admission needs the host. It fixes
    `idlePauseSeconds: 0` and `onTimeout: "destroy"` on the wire and requires
    a lifetime of 1 to 82800 s, default 600 s. Tag keys that start with
    `newly.` (reserved by run.cloud) or `monid.` (reserved here) and env
    names that start with `SBX_` (reserved by run.cloud) are refused at the
    gate.
  - `/destroy-sandbox` RELEASES and issues the `DELETE` itself.
  - `/run-sandbox-command` (`POST .../exec`) and `/write-sandbox-file`
    (`POST .../fs`, `op: "write"`) USE the sandbox. A command waits 60 s by
    default and 90 s at most: one request holds the command, and the API edge
    ends a request near 100 s. `cwd` must be absolute.
  - `/get-sandbox`, `/read-sandbox-file` (`POST .../fs`, `op: "read"`) and
    `/list-sandboxes` READ it. `/list-sandboxes` reads the ownership window
    only, never the pooled account's list.
  - The file endpoints take absolute paths and move one 512 KiB base64 chunk
    per call. A read always sends `length` (default 524288): without it
    run.cloud ignores `offset` and returns the whole file. run.cloud empties
    a file before every write unless told not to, so a write with `offset`
    sends `truncate: false` unless the caller sets `truncate`. Content must
    be well-formed base64 and decode to at most 524288 bytes; a larger chunk
    is refused before the wire. run.cloud answers a file error with a 2xx
    `{error}` body, which the start maps to 404 (no such file), 403
    (permission denied, operation not permitted) or 422 (anything else, such
    as not a directory), so it settles as a provider error at zero usage. A
    read past the end (run.cloud's 502 "invalid size") answers like a read
    at the end: empty content, eof and the real size. An empty file reads
    with size 0 (run.cloud omits it).
  - The provider projection also strips `image_key` and `last_error`.
- **Host conditions** for Monid to confirm (the host is not in this repo;
  the contract in `shared/core/schema/resource/usage.ts` and
  add-resource-lifecycle-saperly's design says readings are cumulative from
  the period start and the host never differences or adds two readings, the
  period boundary being the only settle moment): (a) a release tail's
  cutoff is always strictly before the period end, so a tail is never read
  as a full-period boundary settle (that one rule defers the charge to the
  next period); (b) successive readings in a period replace each other,
  never add up: the reconciler returns the cumulative total on every read. (c)
  the host caps start attempts: a permanently refused key (401) fails every
  attempt after one cheap list call, so an unlimited retry policy would
  never end such a run.
- **Provider notes** are true of every endpoint. The session-only notes
  (platform and session id, normalized coordinates, interaction
  acknowledgements) sit on the session endpoints they describe.
- **Category leaf `code-execution`** for the sandbox endpoints.
- 16 synthetic fixture chains and 23 replay tests.

## Capabilities

- `runcloud-connector`.

## Non-goals

- **Screenshots** are held back. run.cloud answers `GET .../screenshot` with
  raw `image/png` bytes, and the engine's transport decodes every body as text
  (`response.text()`), which corrupts binary. It lands when either side offers
  a JSON-safe form (a base64 variant upstream, or binary-safe decoding here).
- Uploads, screen recordings, camera/microphone injection, Xcode builds,
  saved states, Metro tunnels, scroll/gesture/rotate and the other
  interactions, tags, and keep-alive: a tight first surface.
- Listing sessions: the account is pooled, so a list would show every
  workspace's sessions (saperly's pooled-tenancy rule).
- Sandbox pause and resume, snapshots, images, exposed ports, SSH, desktop
  control, secrets, egress controls, streaming exec and exact CPU/memory
  sizes (the seven size presets and the 0.125 vCPU / 128 MiB default cover
  the first surface).

## Impact

New connector tree, two category leaves, twenty new ids in
`connectors/ids.lock.json` (18 endpoints, 2 resources). No schema, engine, preset or compiler change, so no
version bump.
