# Tasks: add-connector-kookabox

## 1. Provider and resource

- [x] 1.1 `provider.ts`: bearer auth, timeouts, neutral answers for refusals
      about the shared account
- [x] 1.2 `resources/box`: `verify`, `release` with `settledUsage`, and the
      `box-time` meter

## 2. Endpoints (9)

- [x] 2.1 `list-images`, `create-box`, `get-box`, `delete-box`
- [x] 2.2 `run-command`, `start-program`, `read-program`
- [x] 2.3 `write-file`, `read-file` through the command call

## 3. Fixtures and tests

- [x] 3.1 Fixtures from real answers of KookaBox's development API (2026-12-28);
      the prices in them are from before the price change of 2026-12-30
- [x] 3.2 Replay tests: ownership gate, schema gates, refusals, files, programs,
      the meter and release
- [x] 3.3 Live tests gated on `KOOKABOX_API_KEY`: refusals for each endpoint, and
      one box through all of them, for less than A$0.001
- [ ] 3.4 Live run against production with Monid's key

## 4. Before go-live

- [ ] 4.1 KookaBox reports `cost_so_far` for Monid's account in production
- [ ] 4.2 Agree how the Australian dollar pool converts on the broker card
- [ ] 4.3 Compare the meter with KookaBox's own record for a few boxes
