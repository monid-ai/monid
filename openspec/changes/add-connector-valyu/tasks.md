# Tasks: add-connector-valyu

## 1. Provider, Search, and Contents

- [x] 1.1 Define provider, API-key auth, USD credit pool, receipt consolidation,
      and nanodollar evidence with explicit result-price + AI summary fallback.
- [x] 1.2 Align Search request mirror to OpenAPI v2.3.0 (`scope_policy`,
      `include_image_links`, `hls_coverage`, `YYYY` date bounds) with empty
      pre-run estimate.
- [x] 1.3 Align synchronous Contents mirror (`max_age`, `include_image_links`,
      `historical_cache`, date bounds) and updated `$0.00125` / `$0.00375`
      deduplicated URL estimates.

## 2. DeepResearch endpoints

- [x] 2.1 Add async `POST /v1/deepresearch/tasks` with `start`/`poll`/`stop`
      lifecycle, mutually exclusive freeform/workflow union binding, mode +
      URL + deliverable pre-run estimates, and USD cost receipt consolidation.
- [x] 2.2 Add async `POST /v1/deepresearch/tasks/{id}/edit` with
      `Idempotency-Key`, inline `200` / polled `202` handling, and FREE usage.
- [x] 2.3 Add FREE task-scoped endpoints: `status` (`?version=N`), `edits`,
      `edits/{edit_id}`, `versions`, `versions/{n}/restore`, `update`,
      `cancel`, `delete`, `public`, `share` (GET), and `share/update` (POST).

## 3. Tests and fixtures

- [x] 3.1 Synthetic OpenAPI v2.3.0 fixtures for Search, Contents, DeepResearch
      tasks (happy + failed), status, edits (inline + async), versions, actions,
      delete, share, and shared error envelopes.
- [x] 3.2 Compiled-artifact tests covering provenance/fn interning, wire auth,
      receipt consolidation, zero/missing/invalid receipts, transient poll
      retries, lifecycle stop settlement, estimates, and schema gates across
      all 15 endpoints.
- [x] 3.3 Credential-gated live tests (`search`, `contents`, `deepresearch/tasks`
      in `instant` mode); no paid live calls during development.
- [ ] 3.4 Replace synthetic fixtures with scrubbed recordings when a dedicated
      test account is available.

## 4. Documentation and verification

- [x] 4.1 Update connector README and OpenSpec proposal/spec/tasks.
- [x] 4.2 Add the 15 Valyu identities to `connectors/ids.lock.json`; verify
      fmt, lint, check, full replay test suite, deterministic compile,
      version gate, and catalog inspection.
- [ ] 4.3 Resolve pre-existing upstream identity-lock drift independently:
      only the 15 Valyu entries are added to `connectors/ids.lock.json`.
