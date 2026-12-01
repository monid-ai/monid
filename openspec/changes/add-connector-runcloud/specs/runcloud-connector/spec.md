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
creation and two ESTIMATED lines, `cpu` at 0.00000246 and `memory` at
0.00000083175 `default` credits (US dollars) per SECOND. Each reconciler SHALL
read `GET /run-cloud/sandboxes/{id}/cost`: `cpu` is the `cpu` plus `cpu_burst`
meters' nanodollars, `memory` the `memory` meter's, divided by 1e9.

#### Scenario: A final record
- **WHEN** the record is `final`
- **THEN** each line reads its own meters' amount

#### Scenario: Not final for an ended sandbox
- **WHEN** the record is `accruing` and the sandbox is destroying, destroyed,
  failed, deleted or 404
- **THEN** the reconciler throws, so the host settles later

#### Scenario: A later period
- **WHEN** the window starts at or after the record's `endedAt`
- **THEN** the reading is zero

#### Scenario: Verify and release
- **WHEN** the sandbox reads 404 or an ended state
- **THEN** verify answers inactive; release answers released for a 2xx or 404
  `DELETE`, and otherwise re-reads and throws unless the sandbox has ended

### Requirement: Creating a sandbox
`/create-sandbox` SHALL send `{runId}:create` as the `Idempotency-Key`, SHALL
send `idlePauseSeconds: 0` and `onTimeout: "destroy"`, and SHALL require
`timeoutSeconds` from 1 to 82800, default 600. A 2xx without an id SHALL fail
the run with `PROVISION_CONSTRUCT`.

#### Scenario: The default create
- **GIVEN** the body `{}` and run id `run-42`
- **WHEN** the start executes
- **THEN** the wire body is
  `{timeoutSeconds: 600, idlePauseSeconds: 0, onTimeout: "destroy"}` and the
  `Idempotency-Key` is `run-42:create`

### Requirement: Sandbox endpoints are ownership-gated
`/run-sandbox-command` and `/write-sandbox-file` SHALL use, `/get-sandbox` and
`/read-sandbox-file` SHALL read, and `/destroy-sandbox` SHALL release the
sandbox named by the `sandboxId` path parameter. `/list-sandboxes` SHALL
answer from the ownership window with no upstream call.

#### Scenario: A foreign sandbox never reaches run.cloud
- **WHEN** a workspace sends a sandboxId it does not own
- **THEN** the run answers 404 with zero usage and no upstream call

### Requirement: Sandbox file errors are errors
`/read-sandbox-file` and `/write-sandbox-file` SHALL map a 2xx body with a
string `error` to 404 (no such file, not a directory), 403 (permission denied)
or 422 (anything else), with `providerHttpStatus` the vendor's status.

#### Scenario: A missing file
- **WHEN** run.cloud answers 200 `{error: "open ...: no such file or directory"}`
- **THEN** the run answers 404, `isProviderError` true, zero usage
