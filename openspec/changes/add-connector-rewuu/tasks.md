# Tasks: add-connector-rewuu

## 1. Decisions

- [x] 1.1 Scope is the ten documented REST endpoints: `GET /me`,
      `GET /forms`, `GET /forms/{id}`, `GET /forms/options`, `POST /forms`,
      `POST /events`, `GET /individual-links`, `GET /conversations`,
      `GET /conversations/{id}`, `GET /withdrawals`
- [x] 1.2 Billing is BYOK: every doc FREE, no credits pool, no
      `consolidate` (design D2)
- [x] 1.3 The two POSTs carry `UUIDv5(namespace, data.run.runId)` as
      `Idempotency-Key` through one shared lifecycle start (design D4)
- [x] 1.4 Explicit identities only where the path or the method collides:
      `rewuu#forms/create` and `rewuu#forms/options` (design D3)
- [x] 1.5 One new leaf, `customer-feedback` (design D7)
- [x] 1.6 Fixtures are synthetic; no Rewuu key is held (design D8)

## 2. Read the vendor surface

- [x] 2.1 Read `https://rewuu.com/docs/api` (2026-12-12): base
      `https://rewuu.com/api/rest/v1`, Bearer `rwu_...`, one business per
      key, scopes and allowances
- [x] 2.2 Read the published form request and response shapes, the event
      request and the two answers (`started: true` with a link,
      `started: false` with an optional `repeat`), the conversation shape,
      the withdrawal rows and the individual-link rows
- [x] 2.3 Confirm the page bounds: `/forms` 1–100 (default 25);
      conversations and withdrawals 1–50 (default 20); one page per run
- [x] 2.4 Confirm `POST /events` requires `Idempotency-Key` and
      `POST /forms` accepts a UUID key
- [x] 2.5 Confirm the published lists behind `GET /forms/options` (16
      languages, three tones, two name formats) and the form bounds
      (name 1–60, purpose 1–200, three custom fields of 30 characters)

## 3. Provider

- [x] 3.1 `connectors/rewuu/provider.ts`: meta in the wording standard's
      product language, `presets.auth.bearer()`, base URL, FREE model,
      three notes (one business per key; the caller's own plan; 429 as
      data)
- [x] 3.2 No provider lifecycle, `toRequest`, `consolidate`, output hooks
      or static headers
- [x] 3.3 `connectors/categories.ts`: add `customer-feedback`

## 4. Endpoints (10)

- [x] 4.1 `me`, `forms`, `forms/{form_id}`, `forms/options` — declarative
      reads; strict empty query on the pathless reads
- [x] 4.2 `forms/create` — strict body mirror and the shared
      Idempotency-Key start
- [x] 4.3 `events` — strict body mirror and the shared Idempotency-Key
      start
- [x] 4.4 `individual-links`, `conversations`,
      `conversations/{conversation_id}`, `withdrawals`
- [x] 4.5 Every endpoint carries `docsUrl`, the `customer-feedback`
      category, and notes for its own path, paging or error behaviour

## 5. Tests and fixtures

- [x] 5.1 Ten synthetic fixtures for the success shapes and one 404
- [x] 5.2 `provider.test.ts`: exact identity set; one host, one inject,
      FREE on every doc, no credential in any doc
- [x] 5.3 Wire suite: `Authorization: Bearer`, POST bodies, and a UUID
      `Idempotency-Key` on both POSTs
- [x] 5.4 Replay each endpoint, including `201` as success and the 404 as
      provider data at zero usage
- [x] 5.5 Input gates: name over 60, unknown field, limit 0 and 101,
      non-UUID path, bad event type, event without `details`, bad `since`

## 6. Validation

- [x] 6.1 `deno task check` — clean
- [x] 6.2 `deno task lint` — clean
- [x] 6.3 `deno task test` — 1557 passed, 0 failed (rewuu: 19 passed)
- [x] 6.4 `deno task ids:check --update`, then `deno task ids:check` —
      OK, 778 endpoints, 2 resources
- [x] 6.5 `deno fmt --check` — the connector tree is formatted; the two
      pre-existing workflow YAML diffs on `main` are untouched

## 7. PR

- [x] 7.1 Branch `feat/add-rewuu-connector` on `madashti23/monid`
- [x] 7.2 One commit: the connector, the leaf, the lock and this change
- [ ] 7.3 Open the pull request to `monid-ai/monid`
