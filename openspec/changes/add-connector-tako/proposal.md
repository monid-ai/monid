# Proposal: add-connector-tako

## Why

Tako (tako.com) searches a knowledge graph of licensed, structured data
and the live web in one call. A data result is a card: a chart or table
with its sources, a description, and rows a caller can fetch. Coverage
includes markets and company fundamentals, economic indicators, people
and companies, website traffic and SEO, sports, weather, and prediction
markets. No connector in the catalog searches structured statistics.

## What Changes

- **connectors/tako**: 2 synchronous endpoints, `X-API-Key` auth, base
  URL `https://tako.com/api`, 75 s timeouts: above the 60 s at which
  Tako stops a request (Tako's own server limit; its docs give no
  number), so a call Tako still bills is not cut off.
  - `tako#v3/search` (`POST /v3/search`), "Search": cards and web
    results.
  - `tako#v1/contents` (`POST /v1/contents`), "Download Content": a
    card's data rows, or a web page's extracted text.
  - Display names are the upstream OpenAPI summaries.
- **One request through a single-shot `lifecycle.start`** on the
  provider (the mapsdataai and dataforseo shape), because only a
  lifecycle fn sees the status and the headers:
  - 401 (the key is missing or invalid), 402 (Tako balance empty) and
    429 `BUDGET_EXCEEDED` (a spend budget on the key) are Monid's
    account, not the caller's: Monid sends the key, so the caller can do
    nothing about them. They answer 503 with a neutral
    `{error_type: "SERVICE_UNAVAILABLE", error_message}`, the real status
    as `providerHttpStatus`, and an ERROR log that names the key, the
    top-up and the budget (mapsdataai rewrites its account refusal's
    status the same way; the 401: owner, 2026-12-30, from the review of
    this PR).
  - 429 `RATE_LIMIT_EXCEEDED` and 503 keep their status and gain
    `retryAfterSeconds` from the `Retry-After` header, in seconds: Tako's
    OpenAPI tells a caller to retry both after it, and no header reaches
    the caller (the 503: owner, 2026-12-30, from the review of this PR).
    A 529 stays as sent, since Tako asks not to retry it automatically.
    A closed-term fn has no `Date`, so the HTTP-date form is not read.
  - A 2xx without a receipt is logged as a WARN.
  - Every other answer is relayed as Tako sent it. No `fromError`.
- **Billing settles on Tako's own receipt, markup 0.** Every metered Tako
  response carries `usage.total_cost_usd`, the full charge for the call.
  The provider's `usage.consolidate` plucks `usage` out of the output
  and claims that total in one pool, `default`, in US dollars, also when
  it is above the hold.
  - A $0 receipt (`quote_only`, an `offset` past the last row) prunes to
    an empty claim, and the evidence counts nothing for it: the call is
    free. So the base price is a counted line, not a flat `PER_CALL`,
    which would bill it anyway (vaquill cross-state).
  - Without a receipt, search bills its base price plus the `cost` of
    each card delivered `inline` or as a `url` (in `cards`, or flat
    `results` of type `data`), and contents the `cost` of each item
    delivered. A `quote` carries a price, not a charge, and a web
    result's `cost` is the price of a later export even when its text is
    inlined, so neither counts. A 2xx with neither a receipt nor a
    result list bills nothing.
- **Lines.** Search: `call` $0.007 and `deep` $0.005 (`PER_UNIT`
  `RESULT`, 1 or 0), and `metered` (`PER_UNIT` `CREDIT` at $0.00001,
  the smallest unit Tako bills) for the charge above the base price.
  Contents: `call` $0.001 and `metered`. Each endpoint's
  `usage.evidence` reads the receipt (or the delivered items) and the
  prices from its own `usage.model`, so with a receipt the derived total
  equals the claim; a receipt below the base price bills the receipt
  and shows as `usage.mismatch`.
- **Every hold is an upper bound.** Tako prices some data per unit
  (website traffic and SEO cards) and prices card rows by source, so a
  call's cost isn't known before it runs. Each paid endpoint has a cost
  cap that Tako enforces, and the estimate holds the cap:
  - Search: the base price, `deep` at effort deep, and
    `sources.data.max_variable_cost_usd` (default $0.25) when the data
    source is present. With `sources.data.include_contents`, also $0.001
    per card and $1.60 per 1,000 rows for min(`count`, 4 at fast and
    instant, 8 at deep) cards, the effort's cap without a `count`, and at
    most 2,000 rows plus a 20-row
    preview per card, never more than cards × `max_rows`. The cards of
    one response share a budget of 2,000 billable rows, spent in card
    order; a card past it still returns a short preview, billed too, or
    no rows (OpenAPI `ContentItem.truncated`). Tako's docs disagree on
    that budget: the OpenAPI says the cards "share a 2,000-billable-row
    budget and a 20,000-row budget"; the pricing page says "All cards
    share a budget of 20,000 inline rows". The hold follows the 2,000
    billable rows of `fixtures/recorded-search-inline-rows.json`
    (2026-12-14: three cards asked for 1,000 rows each returned 1,000,
    1,000 and 20, and all 2,020 were billed); that list cards stop at
    2,000 too is inferred, not recorded. $1.60 is the sum of every paid
    feed's row rate, the most Tako bills for one row. A web-only search holds the base price.
    `{query}` holds $0.257, deep $0.262.
  - Contents: `max_cost_usd`, required, at least the $0.001 base price;
    nothing with `quote_only`. Tako prices the call before it reads any
    data and returns an unbilled 422 `COST_CAP_EXCEEDED` when the price
    is above the cap.
  - Caps are read at 6 decimals, so $0.07 is 7,000 credits, not 7,001.
- **Binding changes from Tako's schema:**
  - Search: `effort` defaults to `fast` (Tako's default);
    `sources` defaults to `{data: {}, web: {}}`, which is what Tako
    searches when `sources` is omitted, so the data defaults apply;
    `sources.data.include_contents` defaults to `false` and
    `sources.data.max_rows` to 20, so the estimate prices the values Tako
    uses; `sources.web.highlights` defaults to `true`. Tako's API defaults
    highlights to `false` for direct callers; for gateway users,
    highlights give better results, because the agent reads the
    snippet instead of fetching the page.
  - Search: `max_variable_cost_usd` defaults to $0.25, because Tako
    leaves per-unit data uncapped when it is absent.
  - Search: `sources.data.count` has no default and goes out only as the
    caller sets it (owner, 2026-12-30, from the review of this PR).
    Without it Tako takes 5, or as many as
    `output_settings.flat_results.max_results` asks (at most 20), while
    a sent `count` always stands: sending 5 would hold a deep search
    with `max_results` above 5 to 5 of its 8 cards. The hold takes the
    effort's card cap instead: deep with `include_contents` and no
    `count` holds $0.526, not $0.427. `max_rows` 20 is still sent:
    without it Tako inlines up to the account's inline row cap, which is
    not measured, so the hold could only take the worst case. Its
    description says that a people or company list inlines up to that
    many rows of the list's export, the default 20 included.
  - Search: `variable_cost` (both spellings) isn't exposed. Tako
    rejects it next to a cap, and the cap always has a value.
  - Search: `sources.data.mode`, `output_settings.force_refresh` and
    the legacy `sources.tako` aren't exposed. Tako documents the first
    two as having no effect.
  - Search: an empty `sources` object fails INVALID_INPUT
    (`minProperties: 1`, the heygen `.meta()` shape); Tako answers it
    with a 400. `sources.data.strict` without `node_ids`, and
    `flat_results.snippet_max_chars` with `sources.web.snippet_max_chars`,
    are cross-field rules a compiled schema cannot hold: they are notes,
    and Tako answers them with an unbilled 400.
  - Contents: `mode` defaults to `inline`, so an agent gets
    the rows or page text in the response instead of a download link.
    Tako's API defaults to `url` for direct callers. A web page bills
    the same in either mode.
  - Contents: `quote_only` and `premium` are exposed. A quote holds and
    bills nothing. `premium` with `content_format` `card_json` is a note
    (Tako answers 400, unbilled).
  - Contents: `max_cost_usd` may be 0, because a free quote needs no
    budget; the hold is at least the base price. `url` may not be empty.
  - Contents: two notes repeat what the field descriptions say: an
    `offset` above 0 answers 422 on a card with a date column, a sports
    card or `content_format` `card_json`, and Tako rejects `highlights`
    on a card URL.
  - Search and contents: where Tako's OpenAPI types a field
    `anyOf: [..., null]`, null is accepted and read as absent (owner,
    2026-12-23, from the review of this PR): the binding default is sent
    (`max_rows` 20, `max_variable_cost_usd` 0.25), a field without one,
    `count` included, is not sent, and the hold and the charge are the ones
    without the field. The 19 fields: search `sources.data` `count`,
    `max_rows`, `max_variable_cost_usd`; `sources.web` `count`,
    `category`, `snippet_max_chars`, `published_after`,
    `published_before`; `location`, `timezone`, `include_related`,
    `output_settings`, its `image_dark_mode` and `flat_results`, and that
    object's `max_results` and `snippet_max_chars`; contents `max_rows`,
    `highlights` and `highlights.query`. The engine validates the
    compiled JSON Schema and runs no zod transform, so each endpoint's
    `input.toRequest` drops the nulls and sends the defaults, and the
    search estimate reads a null as its default. `zdr` and
    `variable_cost` stay unexposed; contents `max_cost_usd` stays
    required, so null fails INVALID_INPUT like a missing cap; null on a
    field Tako does not type nullable, such as `effort` or
    `sources.data`, fails INVALID_INPUT. The notes of both endpoints say
    that null reads as omitted, and the `max_variable_cost_usd`
    description says that an omitted or null cap is 0.25: unlike at
    Tako, omitting it never lifts the cap.
  - `zdr` isn't exposed on any endpoint: it is a Tako account
    entitlement Monid's account doesn't have.
- **Category leaves.** Search under `web-search`, `macro` and
  `equities`; contents under `web-extraction`. `macro` ("Macro & Rates")
  is the leaf Monid's hosted catalog already uses for macroeconomic
  data; no other new leaf.
- **Fixtures** are the drill's real recordings of 2026-12-14, trimmed,
  with `request_id` replaced; the 401, 402 and 429 answers are synthetic.

## Capabilities

- `tako-connector`.

## Non-goals

- `/v1/answer`, the agent run endpoints, the graph endpoints, the
  company and people search and enrichment endpoints, monitors,
  notification channels, sports lookups and Thin-Viz.
- Host concerns a connector cannot declare: selling Tako to signed-in
  workspaces only (not over x402 or MPP, since Tako allows Monid's whole
  account 20 requests a second); per-workspace rate limits (both
  endpoints together at most 3 a second on a sliding 1-second window,
  and 60 a minute on each); and an alarm when a receipt is above its
  hold or missing. The engine has no hold to compare a receipt with,
  and no anomaly channel: a missing receipt is a WARN log here.

## Impact

New connector tree and one category leaf, `macro`. No schema or engine
contract change: `ENGINE_VERSION` unchanged, no new `Unit`, preset, or
hook.
