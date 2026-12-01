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
- **Resource `runcloud/sandbox`**: data is what create returned (`image`,
  `name`, `createdAt`, `milliCpu`, `memMb`, `timeoutSeconds`, each optional);
  a DAY clock; two ESTIMATED lines, `cpu` at $0.00000246 per vCPU-second and
  `memory` at $0.00000083175 per GiB-second (https://run.cloud/pricing, read
  2026-11-30: $0.00000492 per physical core-second, two vCPUs to a core, and
  $0.00000083175 per GiB-second; use above the reservation bills at the same
  rates). Each line's `reconcileUsage` reads run.cloud's own per-sandbox cost
  record (`GET /run-cloud/sandboxes/{id}/cost`, nanodollars per meter): `cpu`
  sums the `cpu` and `cpu_burst` meters, `memory` reads `memory`. While the
  record is `accruing` for a sandbox that has already ended, the reading
  throws, so the host settles late and never undercounts (the record is
  `final` within about 10 minutes). A window that starts after the record's
  end reads zero. `lifecycle.verify` reads the sandbox (404 or an ended state
  is inactive); `lifecycle.release` is an idempotent `DELETE` (2xx or 404 is
  released, anything else is settled by a re-read); a `cost` view reads the
  record live.
- **7 sandbox endpoints, all FREE** (the reservation is the whole cost):
  - `/create-sandbox` PROVISIONS: sends `Idempotency-Key: {runId}:create`;
    fixes `idlePauseSeconds: 0` and `onTimeout: "destroy"` on the wire;
    requires a lifetime of 1 to 82800 s, default 600 s, so a sandbox's whole
    life and its final cost record fall in the first DAY period.
  - `/destroy-sandbox` RELEASES and issues the `DELETE` itself.
  - `/run-sandbox-command` (`POST .../exec`) and `/write-sandbox-file`
    (`POST .../fs`, `op: "write"`) USE the sandbox. A command waits 60 s by
    default and 90 s at most: one request holds the command, and the API edge
    ends a request near 100 s.
  - `/get-sandbox`, `/read-sandbox-file` (`POST .../fs`, `op: "read"`) and
    `/list-sandboxes` READ it. `/list-sandboxes` reads the ownership window
    only, never the pooled account's list. The file endpoints move one
    512 KiB base64 chunk per call; run.cloud answers a file error with a 2xx
    `{error}` body, which the start maps to 404, 403 or 422 so it settles as
    a provider error at zero usage.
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
