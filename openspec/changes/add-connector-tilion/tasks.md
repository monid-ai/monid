# Tasks: add-connector-tilion

## 1. Drill the vendor surface

- [x] 1.1 Pin base url, bearer auth and the request models from
      docs.tilion.dev and the API source
- [x] 1.2 Read the session states (`starting`, `ready`, `closing`, `dead`,
      `closed`, `expired`) and the one-hour terminal record
- [x] 1.3 Read the rates: 0.25 credit per started minute, 2500 credits per
      GiB premium egress, 50 credits per GiB datacenter egress
- [x] 1.4 Settle what is account-scoped under a shared key (profiles, saved
      logins, the recordings list) and leave it out

## 2. Provider and resource

- [x] 2.1 `provider.ts`: bearer auth, `/v1` baseUrl, timeouts,
      `output.fromError` digest with the account-field scrub; no credit pool
- [x] 2.2 `schema/common.ts`: session id, http(s) URL, regions, exit tiers,
      proxy types, device classes
- [x] 2.3 `resources/browser-session`: seed, `verify`, `refresh`, `release`,
      `view`, and the three `reconcileUsage` meters

## 3. Endpoints (26)

- [x] 3.1 Session: open, close (local acknowledgement), status, list (local),
      regions, CDP endpoint, view token, rotate IP
- [x] 3.2 Drive: navigate, act, elements, screenshot, tabs list / open /
      close, session request, export context, restore context, recording
- [x] 3.3 Files: downloads list / get, files list / fetch
- [x] 3.4 Challenges: read page, solve, press-and-hold
- [x] 3.5 `viewport` and `files-upload` authored as disabled, each with a
      `DISABLED.md`

## 4. Fixtures + tests

- [x] 4.1 Fixtures entered by hand from production responses (2026-12-07,
      2026-12-08), each saying so in its description; the ones with no
      capture behind them are prefixed `synthetic-`
- [x] 4.2 Per-endpoint replay tests: happy, ownership gate, schema gate,
      vendor error where the endpoint has one captured
- [x] 4.3 `resource.test.ts`: verify / refresh / release and the meters,
      including the reads that must throw
- [x] 4.4 One live test per endpoint, gated on `liveSkip("tilion")`, each on
      its own session opened and released by `withLiveSession`
- [x] 4.5 Live run green against production (2026-12-08)

## 5. Wiring + docs

- [x] 5.1 Connector `README.md`
- [x] 5.2 fmt, lint, check and test green
- [ ] 5.3 `deno task compiler:compile` and `deno task ids:check` on the final
      revision (run on macOS or Linux; the scripts do not resolve Windows
      paths)

## 6. Review follow-ups

- [x] 6.1 Provider note states what exit traffic costs
- [x] 6.2 Close Browser and Browser Status notes say an id answers 404 once
      it is released
- [x] 6.3 Downloads: Get no longer claims base64 output; its fixture replays
      file content
- [x] 6.4 Restore Context no longer claims a call is free of browser time
- [x] 6.5 Open Browser test asserts the `residential` value on the wire
- [x] 6.6 Provider-error replays for elements, navigate, files-fetch and
      regions; schema-gate cases where they were missing
