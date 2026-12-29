# Proposal: add-connector-anchorbrowser

## Why

Anchor Browser (anchorbrowser.io) runs stealth Chromium in the cloud for AI
agents. Two of its calls fit a per-call catalog: Web Unlocker, which returns
the rendered HTML of a URL behind bot protection, and Perform Web Task, which
hands a plain-language task to an agent driving a real browser. Neither needs
a new engine capability.

## What Changes

- **connectors/anchorbrowser**: `anchor-api-key` header auth (env
  `ANCHORBROWSER_API_KEY`, the same name Anchor's SDKs read), base URL
  `https://api.anchorbrowser.io/v1`, one credit pool `default`
  ("Anchor credits"), and a provider `fromError` for Anchor's three error
  shapes (`{error: string}`, `{error: {code, message}}`, `{message}`). One
  operator key serves every caller, so an answer about that key or its
  account (a wrong key, no credits, the cost limit, the browser quota, a
  rate limit) reaches the caller as a neutral `provider_unavailable` with no
  `raw`; an error about the call or its target passes through.
  - `anchorbrowser#tools/fetch/webpage` (`POST /v1/tools/fetch/webpage`,
    `web-scraping`): synchronous and declarative. The answer is the page,
    not a JSON envelope. PER_CALL 0.00095 credit; Anchor bills only `200`,
    which matches the engine's zero-billed non-2xx. Strict body.
  - `anchorbrowser#tools/perform-web-task`
    (`POST /v1/tools/perform-web-task`, `agents` and `browser-automation`):
    a lifecycle that owns its browser for one run. `start` creates a session
    (recording off, 15 minute cap, 2 minute idle timeout) and submits the
    task into it with `async: true`; `poll` reads the workflow status, and
    once the run is over ends the session and reads its `credits_used`,
    `duration` and `steps`; `stop` does the same. COMPOSITE usage: `browser`
    PER_CALL 0.01, `ai_step` PER_UNIT 0.05, `browser_time` PER_UNIT SECOND
    at 0.05 per hour. The ended session's `credits_used` settles the run as
    the vendor's claim (D27).
- **Every run that used a browser settles on that browser's receipt.**
  Anchor charges per session, not per task, so a completed task, a failed
  workflow, a submit that was never answered and a stopped run all end the
  session, read the receipt and answer 200 with what the session cost. A
  run settles at zero only when no browser was created, or when Anchor
  refused the task at submit (the operator keeps the 0.01 credit of the
  browser it had created).
- `connectors/ids.lock.json`: the two new endpoint ids.

## Capabilities

- `anchorbrowser-connector`.

## Non-goals

- Session endpoints (`/v1/sessions/*`, CDP, OS-level control), profiles,
  identities, stored tasks, recordings, batch sessions. On a hosted key they
  live in one operator account shared by every caller, so one caller's
  session id would be visible to, and controllable by, others. Exposing the
  session as an owned resource, behind the engine's ownership gate, is a
  separate change.
- `agent`, `provider` and `model` on the web task: they change the AI step
  price tier (0.01, 0.05 or 0.10 credit). Every run uses Anchor's default
  model, Standard tier, so the step price is one known rate.
- `human_intervention`: it needs a person on the session's live view, which a
  caller never receives.
- `secret_values`: the host stores each run's input, so a password sent
  there would stay in the run record.
- `tags`: labels for Anchor's own dashboard and lists, which a caller never
  sees.
- `POST /v1/tools/screenshot` and `POST /v1/tools/fetch-webpage`: both open a
  browser that outlives the call and answer without the session id needed to
  end it; screenshot also answers binary PNG.
- A modeled line for data transfer (0.2 credit per GB without the Anchor
  proxy). The receipt bills it and the claim settles it, but no response
  reports bytes, so there is nothing to count and the estimate does not hold
  it. `session.credit_limit` could cap a session's total if a hard ceiling
  is wanted.

## Impact

New connector tree plus two lock lines. No schema or engine contract change:
`ENGINE_VERSION` unchanged, no new `Unit`, preset, hook or category leaf
(`web-scraping`, `agents` and `browser-automation` already exist).
