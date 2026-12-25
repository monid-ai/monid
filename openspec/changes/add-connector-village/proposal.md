# Proposal: add-connector-village

## Why

Village (village.ai) is a people and company data API: plain-language
or structured search over everyone it knows, profile enrichment from a
LinkedIn URL, company enrichment from a domain or URL, work email
lookup, reverse email-to-person lookup, and a person's recent LinkedIn
posts (posts are not in this change; see Non-goals). Its public OpenAPI
is at
`https://docs.village.ai/api-reference/openapi.json` and its rates are on
one published price sheet
(`https://docs.village.ai/api-reference/price-sheet`, 1 credit = $0.02,
no price changes before 2027-06-01; failed calls and misses are free).

It also has people finders, one per question (who works at this company,
who runs this department, who left, a school's alumni, a person's
colleagues), which use no AI and answer in about a second.

Mechanically it is an easy fit: one host, one app secret key (`secret-key` header), 17
synchronous JSON POSTs, no usage meter in any response. Nothing here
needs a new engine capability, so the change carries no `design.md`.

Two facts shape it:

- **One key for every caller.** On Monid all callers share the
  provider's key, and part of Village answers from the key owner's own
  network (search `scope: "network"`, saved lists, network filters and
  counts, company warmth) or synced contacts (the private-contact tier of
  the email lookup). Only Village's global data is offered. The key is a
  Village app's secret key sent alone (`secret-key` header): Village
  answers it from global data only and refuses network calls itself, so
  the binding's pins below are a second guard, not the only one. Usage
  bills the app's credit bank.
- **"Cached is free" is invisible in a response.** Enrichment and the
  reverse lookup are free when Village answers from its cache and billed
  when it fetches live, and the answer does not say which happened.

## What Changes

- **connectors/village** — 17 synchronous endpoints against
  `https://api.village.ai`, `presets.auth.header("secret-key")`, 120 s request and
  run (a plain-language search usually takes 20-60 s), one pool of
  Village credits (`default`).
  - `v2/people/search`, `v2/companies/search`: `PER_UNIT·RESULT`,
    `every: 5`, 1 credit. Village's own fold is ceil(0.2 × results) once
    per call, which is exactly ceil(results / 5); `every: 10, amount: 2`
    would bill 15 results as 4 where Village bills 3. Evidence counts
    `data[]`; an empty page is 0. `limit` is required (the estimate's
    basis), plus a prompt or filters (a union, so it survives as
    `anyOf`).
  - `v2/people/enrich`, `v2/companies/enrich`: `PER_UNIT·RESULT`, 1
    credit, counted 1 when the caller's `mode` is `realtime_only` and 0
    when it is `cached_only`.
  - `v2/people/enrich/emails`: `PER_UNIT·RESULT`, 1 credit when the
    answer's `email` is not null.
  - `v2/people/enrich/by-email`: `COMPOSITE` of `person` and
    `realtime_profile`, 1 credit each, both counted 1 under
    `realtime_only` and 0 under `cached_only`.
  - `v2/people/employees`, `decision-makers`, `hiring-managers`,
    `recruiters`, `founders`, `former-employees`, `students`, `alumni`,
    `colleagues` and `find`: `PER_UNIT·RESULT`, `every: 5`, 1 credit, the
    same fold as the searches. `limit` is required. The company and school
    finders take exactly one of two identifiers, stated as a union.
  - `v2/people/overlap`: `PER_UNIT·RESULT`, 1 credit when the answer's
    `overlapped` is true.
- **Global data only, enforced before the wire.**
  - Both searches: `scope`, `network_filters`, `list_filter`,
    `specific_list_data` and `stream` are not inputs; `include_counts`
    takes `global` only; `toRequest` pins `scope: "global"`.
  - Company search: `output.fromResponse` drops `warmth_score` and
    `warmth_label` (the key owner's warmth to each company). Billing
    settles on the raw envelope first, so the strip cannot move a bill.
  - Email lookup: `search_deeper` is not an input; `toRequest` pins it
    true, which is how Village skips the key owner's synced contacts.
- **Priced modes only.** Enrich person, enrich company and the reverse
  lookup require `mode`, narrowed to `realtime_only` or `cached_only`.
  Village's default `cached_first` is left out because its answer does
  not say whether it was billed.
- **ids.lock.json** gains the 17 `village#v2/...` ids.

## Non-goals

- Everything that answers from the caller's own Village account: warm
  intro paths, connection ranking, network lists, saved lists,
  sequences, projects, webhooks, sorting, the user endpoints.
- Bulk variants and refresh endpoints.
- SSE streaming of search results.
- LinkedIn posts (`/v2/people/posts`): it follows in a separate change
  once Village deploys key-alone access to it and a live call passes.

## Known differences from Village's own bill

Written down so a reviewer can weigh them; each is the conservative
side for the key owner and is stated in the endpoint `notes`.

- Reverse lookup under `realtime_only` bills the published 2 credits.
  Village waives the `person` credit for an address it resolved before;
  the answer does not say so.
- Company enrichment under `realtime_only` bills 1 credit for a domain
  Village has no company for and reads from its website instead (free at
  Village); the answer does not mark that path.
