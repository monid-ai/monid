# Proposal: add-connector-since

## Why

[Since.dev](https://since.dev) records what changed after a model's training
in the software code depends on: every package in 18 registries, every AI
model's retirement on each platform that serves it, API changes, and runtime
end-of-life dates, each with its source. Agents write model ids, dependency
versions and runtime versions from training data that is months old; these
reads tell them which ones have retired or broken since. Submitted by the
vendor.

This first change ports the three public reads Since.dev serves free and
without a key (https://since.dev/docs), so the whole connector is FREE. The
metered reads (`GET /v1/changes`, `POST /v1/check`) are a later change that
needs a Monid key on a Since.dev workspace and a per-call rate.

## What Changes

- **connectors/since** — provider (`presets.auth.bearer()` on
  `https://api.since.dev/v1`, provider-level FREE usage model, provider-level
  `output.fromError` reading `message`, then `error`) + 3 synchronous GETs:
  - `calendar` — `GET /v1/calendar`: retirement and end-of-life dates for AI
    models, APIs and runtimes, soonest first, with platform, days left,
    replacement and source; filters `provider`, `kind`, `category`,
    `within`, `from`, `until`, `id`, `path`, `limit`, `cursor`.
  - `since-model` — `GET /v1/since/{model}`: what has changed since one
    model's training data ends.
  - `package` — `GET /v1/packages/{ecosystem}/{name}`: one package's breaking
    changes, version by version.
  The bearer key is accepted and ignored by these routes; it is declared so
  the metered endpoints add no new auth.
- **connectors/categories.ts** — one new leaf, `software-changes`.
- **Provider-level fixture chains** — one recorded happy path per endpoint
  and one recorded 404 `not_listed` envelope (recorded 2026-12-06).
- **openspec/changes/add-connector-since** — this proposal; no `design.md`
  (no schema/engine contract change).

## Capabilities

- `since-connector`.

## Non-goals

- `GET /v1/changes` and `POST /v1/check` (metered per call on a Since.dev
  workspace), and `fix_code`'s pull requests (they need a connected
  repository).
- `POST /v1/scan` (a public repository scan): it is free but limited per
  client address per day, which a shared egress would reach at once.
- `/v1/calendar.ics` and `.rss` (feeds, not agent calls).

## Impact

New connector tree and one category leaf; no schema/engine/compiler changes,
so the version stays.
