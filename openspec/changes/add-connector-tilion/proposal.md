# Proposal: add-connector-tilion

## Why

Tilion is a stealth cloud browser: an agent opens a Chrome session, drives it
over plain HTTP (navigate, act, read, screenshot, download) or attaches to it
over CDP or Playwright, and closes it when the task is done. It is built for
sites behind bot protection, with residential exits and challenge solving.

It fits the connector standard without a new engine capability. The browser is
a long-lived thing a workspace owns, which is the resource model
(`refine-resource-model`, D38-D47): one endpoint provisions it, every other
endpoint uses it, one endpoint releases it, and what it costs is time and
traffic over its lifetime, not a price per call.

## What Changes

- **connectors/tilion** - 26 endpoints against `https://back.tilion.dev/v1`,
  bearer auth, all under the new `browser-automation` category.
  - Session (8): open, close, status, list, regions, CDP endpoint, view
    token, rotate IP.
  - Drive (11): navigate, act, elements, screenshot, tabs list / open /
    close, session request, export context, restore context, recording.
  - Files (4): downloads list / get, files list / fetch.
  - Challenges (3): read page (`extract`), solve, press-and-hold.
- **One resource, `tilion/browser-session`.** `tilion#session` provisions it;
  the other session routes `use` it, keyed on the `session_id` that goes on
  the wire; `tilion#session/{session_id}` releases it. A session id the
  workspace did not open answers a uniform 404 before any upstream call.
- **Every call is FREE; the resource carries the bill.** Three reconciled
  meters in Tilion credits: `browser-time` (15 credits per 3600 seconds,
  counted per second), `egress-premium` (2500 credits per GiB for
  residential, ISP and mobile exits) and `egress-datacenter` (50 credits per
  GiB). The dollar conversion stays on the broker card. `release` returns the
  session's final readings as `settledUsage`.
- **Residential always.** Open Browser sends `residential: true` and does not
  offer `residential` as an input: Monid's account ignores `false`.
- **One error digest, and Monid's account stays private.** Tilion answers
  non-2xx in three shapes; the provider's `output.fromError` turns all of them
  into `{error, message, retryable?, raw}`, drops the host account's plan,
  wallet and upgrade fields, answers refusals of Monid's account or key with
  a neutral `provider_unavailable` and the shared-key 429s as busy capacity.
  `output.fromResponse` drops `owner` from success bodies.
- Fixtures captured from production runs, plus a credential-gated live test
  per endpoint.

## Capabilities

- `tilion-connector`.

## Non-goals

- Saved logins and browser profiles. Tilion scopes them to the account, and
  Monid holds one key for every workspace, so one workspace's signed-in state
  would reach another's browser. They return with per-workspace scoping.
- The account-wide recordings list, for the same reason.
- `viewport` and `files-upload` are defined but disabled
  (`endpoint.disabled.ts`, each with a `DISABLED.md`).
- Bring-your-own proxy, the VNC desktop routes, and mobile exits as an input.

## Impact

New connector tree, one category leaf (`browser-automation`) and a README
row. No new `Unit`, preset or hook, and no engine, compiler or schema change.
