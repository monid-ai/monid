# Tasks
- [x] Compare live hosts and verify filter names and semantics against API and source.
- [x] Add no-credential FREE provider and read-only list/detail schemas.
- [x] Record real empty-list and not-found fixtures with record task; label populated source-shaped examples synthetic.
- [x] Add replay and input-validation tests.
- [x] Run deno task check && deno task test and live engine:run for both endpoints (1325 passed, 0 failed, 226 ignored; live list 200 empty, detail 404).
- [x] Commit locally on add-connector-omakase-box; no remote actions.

## Pending-import extension
- [x] Fast-forward fork branch to bf8c0d1 (jobs category and locked identities).
- [x] Add FREE, no-credential bounties/import POST, strict input schema and locked identity.
- [x] Replace read-only-only copy with the authorized GitHub approval and PR draft/ready loop; retain human-payment caveat and real refresh/expiry timing.
- [x] Add synthetic import success/error fixtures and compiled-artifact replay/input validation tests.
- [x] Run deno task check && deno task test (1334 passed, 0 failed, 226 ignored); commit locally without pushing.

## Packaged-branch prepare extension
- [x] Read local PF53 prepare/input/llms contract; add strict FREE, no-credential prepare endpoint and lock its identity.
- [x] Extend shared imperative workflow with prepare/push/exact issue/import/authorized approval and post-push exposure caveat.
- [x] Add synthetic success/refusal/limit fixtures and compiled-artifact replay, wire, boundary and description tests.
- [x] Run deno task check (exit 0) and Omakase connector tests (21 passed, 0 failed); commit locally without pushing. Serialized UTF-8 body size and rendered issue limits remain upstream checks; schema mirrors field/path/count bounds without transforming the request.

## Payment coverage extension (Omakase PR #58)
- [x] Reconcile final merged master 5dd1ebbc grammar/facts: merge-time readiness (unknown is not ready), deployment cutoff, automatic_charge_off, setup rail_choice/choice_url/via, owed_now payout_setup_urls/rail_choice, and final reasons. Add terminal solver-not-ready fixture and compiled-description/passthrough assertions.
- [x] Final merged-source checks: deno task check exited 0; connector tests passed 33/33. The new terminal-case reason assertion initially omitted that third shape; corrected the new case without weakening existing ready/blocked assertions. Fetched PR source branch: unchanged at 95eab919, ancestor of local HEAD, so no rebase required. Publish by ordinary fast-forward push; keep PR 284 draft.
- [x] Reconcile shared agent instructions and compiled-description assertions with final PR #58 source 2a5f5312: default-rail choice, explicit-only fallback, via grammar, no-late-charge, pay-now origin and settled discovery; correct imported plain-approval wording. Local only, no push.
- [x] Read PR #58 source at 5ee47238 (setup, API, payment facts, comment grammar, llms and initial-approval gating).
- [x] Add FREE, credential-free poster/solver GET setup endpoints, optional bounty schema, locked ids and synthetic success/unavailable fixtures.
- [x] Confirm detail has no dropping output schema/transform; add ready/blocked payment-fact fixtures and passthrough tests including nullable/non-null owed_now.
- [x] Extend shared imperative agent instructions with human setup, initial on-merge consent, pay-now/outside-payment command alternatives and solver payouts; distinguish HTTP reads from charge-triggering GitHub comments.
- [x] Run deno task check (exit 0) and deno test --allow-read --allow-env --allow-write connectors/omakase-box/ (32 passed, 0 failed); local commit only, never push. Initial checks caught a test-only optional-query union type error and detail fixture URL bindings that did not interpolate path ids; both corrected without changing existing tests or engine behavior. Logs: /home/ubuntu/shared_files/monid-payment-check.log and monid-payment-tests.log. No live payment, setup or deployment check.
