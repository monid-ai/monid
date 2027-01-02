# Tasks: add-apify-instagram-reel-scraper

## 1. Drill the actor

- [x] 1.1 Read `/v2/acts/apify~instagram-reel-scraper` (2026-12-08): usage,
      `pricingInfos` (five events, `PAY_PER_EVENT`, effective 2026-03-11)
- [x] 1.2 Read the default build: input defaults (`includeSharesCount`,
      `includeTranscript`, `includeDownloadedVideo` all false; no default
      `resultsLimit`), dataset fields (`videoDuration`, `sharesCount`,
      `transcript`; no file size)

## 2. Schemas

- [x] 2.1 Scaffold `schema/inputs.ts` + `schema/output.ts`; unquote
      identifier keys

## 3. Endpoint

- [x] 3.1 `endpoint.ts`: binding (required `resultsLimit`, add-on gates at
      the published defaults, download narrowed to false), card (four
      lines), estimate, evidence, notes

## 4. Drift suite

- [x] 4.1 `video-download` (the published event name) in the EXCLUDED map,
      with its reason

## 5. Wiring + tests

- [x] 5.1 `test-inputs.json` row (public input only); `CHAIN_COUNTS` row;
      `ids.lock.json` (+1, nothing else)
- [x] 5.2 Estimate spot checks: both add-ons on; the download rejected at
      validation
- [x] 5.3 Verify: fmt · lint · check · test · ids:check · version:check
- [x] 5.4 Drift over this doc against the public `pricingInfo` and default
      build: no findings
