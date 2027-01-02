# Tasks: add-connector-smitline

## 1. Connector

- [x] 1.1 `categories.ts`: the `meetings` leaf
- [x] 1.2 `provider.ts`: bearer auth, one US-dollar pool, `fromError` with the
      message and code only
- [x] 1.3 `join-meeting`: strict input, start / poll / stop, per-second usage,
      the settle wait, allowlisted output
- [x] 1.4 Synthetic fixtures
- [x] 1.5 Replay, billing, stop, isolation and schema-gate tests, and a gated
      live test
- [x] 1.6 `connectors/ids.lock.json` updated
- [ ] 1.7 Maintainer live run with a test credential and a meeting link
      (`SMITLINE_API_KEY`, `SMITLINE_TEST_MEETING_URL`)
