# runcloud-connector (delta)

## ADDED Requirements

### Requirement: run.cloud provider definition
The provider SHALL declare name `runcloud`, `request.baseUrl`
`https://api.run.cloud`, auth `presets.auth.bearer()`, categories
`mobile-simulators` and `code-execution`, and one projection fn on both
`output.fromResponse` and `output.fromError` that deep-omits `orgId`,
`leaseId`, `device`, `hostId`, `org_id`, `host_id`, `placement_class` and
`fleet_group`.
It SHALL NOT declare a lifecycle or a credit pool, because no endpoint bills.

#### Scenario: Pooled internals never reach a workspace
- **WHEN** any endpoint returns a session or an acknowledgement
- **THEN** the output carries no `orgId`, `leaseId`, `device` or `hostId`, and
  the signed viewer `url` is kept

### Requirement: The simulator session is an owned, time-metered resource
`runcloud/simulator-session` SHALL store `{platform}`, declare a one-DAY
CREATION_TIME period and one ESTIMATED line `active-time` priced at $0.02 per
MINUTE, and reconcile it hourly. The reading SHALL be run.cloud's own bill
re-derived from the session payload: `floor(min(releasedAt ?? endIso, endIso)
- createdAt)` seconds at $0.02/60, rounded to nanodollars; zero when the
session never had a `leaseId` or ended before the window started. A failed read
SHALL throw.

#### Scenario: A running session meters to the window end
- **WHEN** a session created at 10:00:00.000Z and still active is reconciled
  for a window ending 10:01:30.999Z
- **THEN** the reading is $0.03 (90 s)

#### Scenario: An ended session bills to its release
- **WHEN** a session released at 10:07:30.500Z is reconciled hours later
- **THEN** the reading is $0.15 (450 s), and a window starting after the
  release reads $0

#### Scenario: Verify and release
- **WHEN** the session is no longer `active` or `provisioning`
- **THEN** verify answers inactive with the status as reason
- **WHEN** release's `DELETE` answers 503 and a re-read shows the session
  released
- **THEN** release succeeds; if the re-read still shows it active, release
  throws so the platform retries

### Requirement: Starting a session
`/start-session` SHALL `POST /run-cloud/{platform}` with an
`Idempotency-Key` of `{runId}:start`, provision the session from the raw
response's `id` and `platform`, and be FREE. The binding SHALL default
`inactivityTimeout` to `5m` and `hardTimeout` to `30m`, and SHALL refuse
`none` for the idle timeout.

#### Scenario: Defaults and idempotency reach the wire
- **WHEN** a caller starts an Android session with an empty body under run id
  `run-42`
- **THEN** the request carries `Idempotency-Key: run-42:start` and the body
  `{inactivityTimeout: "5m", hardTimeout: "30m"}`

#### Scenario: A 2xx without an id is an alarm
- **WHEN** the create answers 201 without a readable `id`
- **THEN** the run fails `PROVISION_CONSTRUCT`

### Requirement: Session endpoints are ownership-gated
Every session endpoint SHALL take `{platform, sessionId}` path parameters and
key its binding on `$.pathParams.sessionId`: `/tap`, `/swipe`, `/type-text`,
`/press-key`, `/press-button` and `/open-url` USE the session; `/get-session`,
`/read-screen` and `/device-logs` READ it; `/stop-session` RELEASES it and
issues the `DELETE` itself.

#### Scenario: A foreign session never reaches run.cloud
- **WHEN** any session endpoint is called with a session id the workspace does
  not own
- **THEN** it answers the uniform 404 with zero usage and no upstream call

### Requirement: Interactions map to the vendor's action route
The five interaction endpoints SHALL `POST
/run-cloud/{platform}/{sessionId}/interactions` with the caller's body plus
`action` (`tap`, `swipe`, `typeText`, `pressKey`, `pressButton`), and SHALL
enforce `SIMULATOR_INTERACTION_LIMITS`, `SIMULATOR_KEYS` and
`SIMULATOR_BUTTONS` from the run.cloud SDK in their schemas.

#### Scenario: A tap is a tap on the wire
- **WHEN** `/tap` is called with `{x: 0.25, y: 1}`
- **THEN** the body sent is `{x: 0.25, y: 1, action: "tap"}`

### Requirement: Reading the screen
`/read-screen` SHALL flatten the accessibility tree depth-first in screen
order, skip `group`/`other`/`window`/`application`/`scroll-view`/`list` nodes
with no label, value or identifier, keep the first 400 elements, and give each
its rounded bounds and a normalized `center` (three decimals), with `truncated`
set when elements were dropped.

#### Scenario: More than 400 elements
- **WHEN** a screen has 450 labelled rows
- **THEN** the output has 400 nodes and `truncated: true`

### Requirement: The sandbox is an owned, reservation-metered resource
The resource `runcloud/sandbox` SHALL declare a DAY period anchored at
creation and two ESTIMATED lines priced per SECOND for one unit, `vcpu` at
0.00000246 and `memory-gib` at 0.00000083175 `default` credits (US dollars).
Each reconciler SHALL read `GET /run-cloud/sandboxes/{id}/cost`: `vcpu` is the
`cpu` plus `cpu_burst` meters' nanodollars, `memory-gib` the `memory` meter's,
divided by 1e9. A final record SHALL read zero when its `endedAt` is before
the window start, zero for a full-period boundary settle whose period end is
at or before `endedAt`, and the whole total otherwise.

#### Scenario: A sandbox that lives into a second period
- **GIVEN** a final record that ended 27.5 hours after the provision
- **WHEN** the first, second and third period boundary settles are read
- **THEN** the readings are zero, the whole total, and zero

#### Scenario: A release tail with a late endedAt
- **GIVEN** a release in the first period, and an `endedAt` the next day
- **WHEN** the tail window of the first period is read
- **THEN** the reading is the whole total

#### Scenario: A running sandbox
- **WHEN** the record is `accruing` and the sandbox has not ended
- **THEN** the reading is zero

#### Scenario: Not final for an ended sandbox, or unreadable
- **WHEN** the record is `accruing` and the sandbox is destroying, destroyed,
  failed or 404, or its read answers any other non-2xx, or its state is
  unknown
- **THEN** the reconciler throws, so the host settles later

#### Scenario: Verify follows run.cloud's states
- **WHEN** the sandbox is pending, starting, building_image, running,
  resuming, pausing or paused
- **THEN** verify answers active
- **WHEN** it is stopped, interrupted, archived, destroying, destroyed,
  failed or 404
- **THEN** verify answers inactive
- **WHEN** its state is unknown or the read answers another non-2xx
- **THEN** verify throws

### Requirement: Creating a sandbox
`/create-sandbox` SHALL send `wait: false`, `{runId}:create` as the
`Idempotency-Key`, `idlePauseSeconds: 0` and `onTimeout: "destroy"`, and SHALL
require `timeoutSeconds` from 1 to 82800, default 600. It SHALL add the tag
`monid.run=<runId>` and refuse caller tag keys that start with `monid.`, and
SHALL first list by that tag and continue with a sandbox it finds. It SHALL
provision only a sandbox it read as `running`.

#### Scenario: A retry after an uncertain start
- **WHEN** the list by the run tag finds a sandbox
- **THEN** the start continues with it: no workspace bound, no second create

#### Scenario: An uncertain answer
- **WHEN** the create answers 401, 403, 408, a rate-limit 429, 409
  `sandbox_create_in_progress`, any 5xx, is lost, or answers 2xx without an
  id, or the run-tag list is not a 2xx with an `items` array
- **THEN** the attempt fails (retriable), and nothing settles

#### Scenario: A refusal
- **WHEN** the create is refused (402, the account-limit 429, another 4xx,
  or the workspace bound)
- **THEN** the start lists by the run tag again, destroys what it finds and
  confirms each by a fresh read, and settles only then; otherwise it fails

#### Scenario: A read without a state
- **WHEN** the poll reads a 404, any other non-2xx, or a 2xx with no `state`
- **THEN** it polls again; it never settles or destroys on that read

#### Scenario: A sandbox that does not run
- **WHEN** the poll reads the sandbox in any state other than pending,
  starting, building_image or running, or the key replays an ended sandbox
- **THEN** the poll destroys it, settles an error once a fresh read shows it
  destroying, destroyed or failed, and provisions nothing

#### Scenario: The run's time is up
- **WHEN** stop runs while the sandbox is still starting
- **THEN** it destroys the sandbox (the one it knows, or what the run tag
  finds) and settles 504, or answers UNRESOLVED if the destroy is not
  confirmed; it never sends the create again

#### Scenario: Workspace bound and tags
- **WHEN** the workspace owns 10 sandboxes, or 16 reserved vCPUs would be
  exceeded, or the body has more than 32 tags
- **THEN** the run answers 429 or 400 with no upstream call

#### Scenario: The shared account's limits and the fleet stay home
- **WHEN** run.cloud refuses with 402, the account-limit 429, or a full
  fleet's 409 (`scheduler: no host with capacity`)
- **THEN** the output is `{code: "capacity_unavailable", error}`, without the
  account's limits, host ids or health reasons
- **WHEN** it refuses with any other status than 400, 413 or 422
- **THEN** the output is `{code: "create_refused", error}`

### Requirement: Sandbox endpoints are ownership-gated
`/run-sandbox-command` and `/write-sandbox-file` SHALL use, `/get-sandbox` and
`/read-sandbox-file` SHALL read, and `/destroy-sandbox` SHALL release the
sandbox named by the `sandboxId` path parameter. `/list-sandboxes` SHALL
answer from the ownership window, tags included, with no upstream call.

#### Scenario: A foreign sandbox never reaches run.cloud
- **WHEN** a workspace sends a sandboxId it does not own
- **THEN** the run answers 404 with zero usage and no upstream call

### Requirement: Sandbox file transfers are exact
`/read-sandbox-file` SHALL always send `length` (default 524288).
`/write-sandbox-file` SHALL send `truncate: false` when `offset` is set and
`truncate` is not, and SHALL refuse content that decodes to more than 524288
bytes before the wire. Both SHALL map a 2xx body with a string `error` to 404
(no such file), 403 (permission denied, operation not permitted) or 422
(anything else).

#### Scenario: A chunk at an offset
- **WHEN** AAAA is written, then BBBB at offset 4
- **THEN** the file holds AAAABBBB

#### Scenario: A read at an offset
- **WHEN** 3 bytes are read at offset 2 of AAAABBBB
- **THEN** the content is AAB

#### Scenario: A read past the end, and an empty file
- **WHEN** a read at offset 100 of an 8-byte file answers 502 "invalid size"
- **THEN** the output is empty content, eof, next_offset 100 and size 8
- **WHEN** an empty file is read
- **THEN** the output has size 0
