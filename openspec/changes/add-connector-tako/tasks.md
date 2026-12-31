# Tasks: add-connector-tako

## 1. Provider and schemas

- [x] 1.1 provider.ts: `X-API-Key` auth, base URL, 75 s timeouts, one
      `default` pool in US dollars, consolidate on
      `usage.total_cost_usd` (a number of at least 0)
- [x] 1.2 Search and contents request schemas mirrored from Tako's
      public OpenAPI spec
- [x] 1.3 Single-shot provider `lifecycle.start`: 402 and 429
      `BUDGET_EXCEEDED` answer 503 with a neutral body and an ERROR log,
      429 gains `retryAfterSeconds`, a 2xx without a receipt is a WARN,
      everything else relayed as sent (no `fromError`)

## 2. Endpoints

- [x] 2.1 `tako#v3/search` ("Search"): binding defaults, `variable_cost`
      and `zdr` removed, empty `sources` rejected, `call` + `deep` +
      `metered` model, estimate (cards capped at 4 or 8) and evidence
      (receipt, or the base price plus delivered cards)
- [x] 2.2 `tako#v1/contents` ("Download Content"): `max_cost_usd`
      required and at least 0, `url` non-empty, `quote_only` and
      `premium` exposed, `zdr` removed, `call` + `metered` model, a $0
      hold for `quote_only`
- [x] 2.3 From the review of this PR (owner, 2026-12-23): null on the 19
      fields Tako's OpenAPI types nullable reads as absent (each
      endpoint's `input.toRequest`, the search estimate), tested per
      field for the same hold, body sent, bill and output; the search
      `max_rows` description tells the 2,000-billable-row budget apart
      from the rows a card returns; two contents notes (an offset above
      0 answers 422 on a card with a date column, a sports card or
      `card_json`; `highlights` rejected on a card URL); a note on both
      endpoints that null reads as omitted, and the
      `max_variable_cost_usd` description says an omitted or null cap is
      0.25
- [x] 2.4 From the review of this PR (owner, 2026-12-30): a 401 joins
      the account failures → 503, and the ERROR log names the key; a 503
      gains `retryAfterSeconds` like a 429, a 529 does not;
      `sources.data.count` has no default and goes out only as the
      caller sets it, so an omitted count holds the effort's card cap
      (deep with `include_contents`: $0.427 → $0.526); `max_rows` 20 is
      still sent, and its description says what a people or company
      list card inlines

## 3. Fixtures and tests

- [x] 3.1 Synthetic fixtures for the answers the drill did not record:
      401, 402, 429 `BUDGET_EXCEEDED`, 429 `RATE_LIMIT_EXCEEDED`
- [x] 3.2 Tests: settle on the claim, a receipt below the base price, a
      $0 receipt, the fallback without a receipt (delivered cards only,
      never quotes or web results), holds, wire bodies, schema gates,
      the error matrix and its logs, live gated on `TAKO_API_KEY`
- [x] 3.3 Replace the synthetic fixtures with real recordings: the
      drill of 2026-12-14, trimmed, `request_id` replaced
- [x] 3.4 Live guards on the search hold, because with a receipt the
      evidence derives from it and `usage.mismatch` can't catch drift: a
      search with `include_contents` settles at or below its estimate,
      and every card's `export_pricing` fits the $1.60 per 1,000 rows and
      $0.001 per card the hold assumes

## 4. Wiring

- [x] 4.1 `macro` leaf
- [x] 4.2 Ids added to `connectors/ids.lock.json` by hand, because
      `ids:check --update` also picks up drift from other connectors
- [x] 4.3 fmt, lint, check, test
