# Tasks: add-apify-ethereal-wool-china

## 1. Select the actors

- [x] 1.1 Pull 30/90-day run telemetry per actor and mode: runs,
      succeeded, failed, distinct users (2026-12-16)
- [x] 1.2 Keep the actors and modes with steady successful runs. Drop
      wechat-official-account-scraper, douyin-comments-scraper, and the
      unproven or failing modes (D1)
- [x] 1.3 Drop xiaohongshu-video-transcript-scraper: its live build
      failed its smoke run on 2026-12-16 (upstream note-detail HTTP 400)
- [x] 1.4 Read each actor's `src/main.py` for its charge sites, its cap
      semantics, and what it charges per row, re-read at the
      2026-12-16 paid-plan notice change (charge sites unchanged)

## 2. Schemas

- [x] 2.1 Scaffold `schema/inputs.ts` for all 5 from the public build
      endpoint (token-free) and unquote identifier keys
- [x] 2.2 Confirm no actor publishes dataset fields, so there is no
      `output.ts`

## 3. Endpoints (5)

- [x] 3.1 Transcripts (per started minute): douyin-transcript-scraper,
      bilibili-transcript-scraper
- [x] 3.2 Composite: wechat-channels-scraper (`result` + `video-detail`)
- [x] 3.3 Per-row search: bilibili-scraper, weibo-scraper
- [x] 3.4 Narrow the multi-mode bindings, using omit and strict (D1)
- [x] 3.5 Own evidence fn on every doc that skips the uncharged
      paid-plan notice row (D6)

## 4. Wiring + tests

- [x] 4.1 `connectors/categories.ts`: douyin, bilibili, weibo, wechat
- [x] 4.2 `test-inputs.json` rows (public inputs only), a `CHAIN_COUNTS`
      row for the composite doc, and `ids.lock.json` (+5, nothing else)
- [x] 4.3 Estimate spot checks, a rejection test for the narrowed
      bindings with in-scope twins, and an evidence test (notice row,
      durationSec minutes, videoDetail lines) in `lifecycle.test.ts`
- [x] 4.4 Verify: check · test (`scripts/test-ci.sh`) · lint · fmt ·
      double-compile byte-identity · version:check · catalog smoke
- [x] 4.5 Offline pricing check: run the drift suite's `checkPricing`
      for all 5 docs against the public `/v2/acts` cards, with no token
      and 0 findings, plus a negative control that does produce a
      finding

## 5. Follow-ups

- [ ] 5.1 Offer further modes once their production runs are steady
- [ ] 5.2 Actor side: make `searchKeywords` a prefill instead of a
      default (D3)
- [ ] 5.3 Add xiaohongshu-video-transcript-scraper once a fixed build
      passes its smoke run
