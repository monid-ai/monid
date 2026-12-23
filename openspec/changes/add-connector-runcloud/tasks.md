# Tasks: add-connector-runcloud

## 1. Vendor surface

- [x] 1.1 Map the routes, bodies and responses from the published run.cloud
      SDK (`SimulatorClient`, `SimulatorSession`,
      `SIMULATOR_INTERACTION_LIMITS`, `SIMULATOR_KEYS`, `SIMULATOR_BUTTONS`)
      and https://docs.run.cloud
- [x] 1.2 Pin the rate: $0.02 per active minute, metered per second
      (https://run.cloud/pricing)

## 2. Provider and resource

- [x] 2.1 `provider.ts`: bearer auth, base url, category, the pooled-internals
      strip on both output slots
- [x] 2.2 `resources/simulator-session`: `{platform}` data, DAY clock, the
      `active-time` estimated line and its reconciler, verify, release
- [x] 2.3 Category leaf `mobile-simulators`

## 3. Endpoints (11)

- [x] 3.1 `start-session` (provisions, idempotent start, short defaults)
- [x] 3.2 `stop-session` (releases, issues the DELETE)
- [x] 3.3 `tap`, `swipe`, `type-text`, `press-key`, `press-button`,
      `open-url` (uses)
- [x] 3.4 `get-session`, `read-screen` (trimmed, tap-ready), `device-logs`
      (reads)

## 4. Fixtures and tests

- [x] 4.1 16 synthetic provider-level chains
- [x] 4.2 Replay tests: provisioning, idempotency and defaults on the wire,
      the ownership gate on every session endpoint, interaction wire bodies,
      schema gates, read-screen projection and cap, resource meter, verify and
      release
- [x] 4.3 Live check against api.run.cloud (2026-11-16): a real iOS session
      started, opened a URL, read the screen, tapped, typed, read logs and was
      released; every response matched the connector's shapes (real answers
      omit `hostId` and `queued`, which the projection already drops). The
      recorded start is committed as `fixtures/start-session-ios.json`.

## 5. Sandboxes

- [x] 5.1 Map the sandbox routes from https://docs.run.cloud/sandboxes and
      the SDK (`cloud.sandboxes`); pin the rates from
      https://run.cloud/pricing (2026-11-30)
- [x] 5.2 `resources/sandbox`: data, DAY clock, the `vcpu` and `memory-gib`
      estimated lines and their cost-record reconcilers, verify, release, the
      `cost` view
- [x] 5.3 Seven endpoints: `create-sandbox` (provisions), `destroy-sandbox`
      (releases), `run-sandbox-command` and `write-sandbox-file` (uses),
      `get-sandbox`, `read-sandbox-file`, `list-sandboxes` (reads)
- [x] 5.4 Category leaf `code-execution`
- [x] 5.5 Fixtures recorded live on 2026-11-30 (pooled and placement values
      replaced), plus five `synthetic-sandbox-*` chains
- [x] 5.6 One `endpoint.test.ts` per sandbox endpoint (happy, provider error,
      schema gate with a passing near-twin, live; `list-sandboxes` makes no
      upstream call and has no live test) and `resources/sandbox/resource.test.ts`
      with a live create-verify-destroy-final-cost run
- [x] 5.7 Review and live-test fixes (2026-12-01): asynchronous create that
      owns or destroys every sandbox it makes; once-only billing across
      periods; verify follows run.cloud's states; unreadable states throw; a
      per-workspace bound of 10 sandboxes and 16 vCPUs; account limits kept
      out of outputs; exact file offsets, lengths and truncation; status
      mapping; tags stored; reserved tag keys and env names refused; session
      notes moved to the session endpoints
- [x] 5.8 Re-review fixes (2026-12-01): the release tail charges a late
      endedAt; the run tag finds a retry's sandbox and lets stop clean up
      without an id; a soft-limit note; paused stays active; window
      timestamps without seconds; a 30-minute create bound; reads past the
      end and empty files
- [x] 5.9 Final leak-hunt fixes (2026-12-02): refusals settle only after the
      run tag finds nothing left; 401, 403 and rate-limit 429 are retried; a
      strict run-tag list; ends and destroys confirmed by a fresh read; a
      read without a state is read again; a run id guard
- [ ] 5.10 Hosted side: a broker rate card row for the sandbox lines (US
      dollars); an alarm on long-deferred settles; a sweep that destroys
      `monid.run`-tagged sandboxes no workspace owns; an alarm on an
      UNRESOLVED stop; confirm the two host conditions in the proposal
- [ ] 5.11 Commands longer than 90 s: a streaming-exec endpoint pair is a
      later change

## 6. Verification

- [x] 6.1 `deno fmt --check`, `deno task lint`, `deno task check`
- [x] 6.2 `deno task test`
- [x] 6.3 `deno task compiler:compile`
