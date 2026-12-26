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
  shapes (`{error: string}`, `{error: {code, message}}`, `{message}`).
  - `anchorbrowser#tools/fetch/webpage` (`POST /v1/tools/fetch/webpage`,
    `web-scraping`): synchronous and declarative. The answer is the page,
    not a JSON envelope. PER_CALL 0.00095 credit; Anchor bills only `200`,
    which matches the engine's zero-billed non-2xx.
  - `anchorbrowser#tools/perform-web-task`
    (`POST /v1/tools/perform-web-task`, `agents`): a lifecycle that owns
    its browser for one run. `start` creates a session (recording off,
    15 minute cap, 2 minute idle timeout) and submits the task into it with
    `async: true`; `poll` reads the workflow status, and on a terminal
    status ends the session and reads its `credits_used` and `duration`;
    `stop` ends the session. COMPOSITE usage: `browser` PER_CALL 0.01,
    `ai_step` PER_UNIT 0.05, `browser_time` PER_UNIT SECOND at 0.05 per
    hour. The ended session's `credits_used` settles the run as the
    vendor's claim (D27).
- `connectors/ids.lock.json`: the two new endpoint ids.

## Capabilities

- `anchorbrowser-connector`.

## Non-goals

- Session endpoints (`/v1/sessions/*`, CDP, OS-level control), profiles,
  identities, stored tasks, recordings, batch sessions. On a hosted key they
  live in one operator account shared by every caller, so one caller's
  session id would be visible to, and controllable by, others.
- `agent`, `provider` and `model` on the web task: they change the AI step
  price tier (0.01, 0.05 or 0.10 credit). Every run uses Anchor's default
  model, Standard tier, so the estimate is exact.
- `human_intervention`: it needs a person on the session's live view, which a
  caller never receives.
- `POST /v1/tools/screenshot` and `POST /v1/tools/fetch-webpage`: both open a
  browser that outlives the call and answer without the session id needed to
  end it; screenshot also answers binary PNG.

## Impact

New connector tree plus two lock lines. No schema or engine contract change:
`ENGINE_VERSION` unchanged, no new `Unit`, preset, hook or category leaf
(`web-scraping` and `agents` already exist).
