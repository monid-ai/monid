# Proposal: add-connector-sosfinder

## Why

[SOSfinder](https://sosfinder.com) is a live US business-registry API: one
call searches any state's Secretary of State registry (all 50 states and
DC) and answers in ONE fixed 60+ field record schema — status and
standing, entity type, formation / dissolution dates, registered agent,
officers, addresses, filing history, annual reports, and filing
documents. It also searches UCC Article 9 liens (debtor, secured party,
or file number) for the states whose filing offices publish them. Priced
in SOSfinder lookups (1 lookup per call — sosfinder.com/docs/api-credits).
Submitted by the vendor. It fills the `government-data` category with KYB
basics agents keep needing: does this company exist, is it in good
standing, who is its registered agent, what liens are filed against it.

## What Changes

- **connectors/sosfinder** — provider (`presets.auth.header("x-api-key")`
  on `https://api.sosfinder.com`, one `default` pool "SOSfinder lookups",
  provider-level `output.fromError` reading `{error}`) + 3 endpoints:
  - `search` — `GET /search`, entity search by name or registry id.
  - `ucc/search` — `GET /ucc/search`, UCC lien search.
  - `ucc/states` — `GET /ucc/states`, the free UCC coverage list.
- **Billing mirrors the vendor's charge policy.** SOSfinder answers input
  mistakes and registry failures as HTTP 200 (`ErrorMessage`, or
  `success: false` + `error`) and reports its charge only in an
  `x-credits-charged` response header, which the declarative path does not
  expose. So `search` and `ucc/search` are leaf `PER_UNIT` (`RESULT`, 1
  lookup each) whose `usage.evidence` is SOSfinder's own
  `charge_policy.is_our_failure`, ported rule for rule: records, a genuine
  no-match, or a caller error count 1; `blocked`, `maintenance`, or a
  scraper failure count 0. The two evidence sources are byte-identical and
  intern to one fnTable entry. No `consolidate` (no body meter).
- **Fixtures** — real recordings (2026-12-08, production) for `search`
  (a by-id lookup of a corporation) and `ucc/states`; `ucc/search` is a
  synthetic fixture that keeps a real recording's exact shape with
  placeholder values, because the live liens named private individuals.
  The charge-policy table and the 401 path are inline fixtures in the
  tests.
- **openspec/changes/add-connector-sosfinder** — this proposal; no
  `design.md` (no schema/engine contract change, no new Units, no new
  categories).

## Capabilities

- `sosfinder-connector`.

## Non-goals

- `GET /document` and `GET /ucc/document` (binary PDF payloads through
  SOSfinder's proxy for registries that block direct downloads). Their
  links in responses need a SOSfinder key; this is stated in the provider
  notes.
- The `raw=true` debug flag on `/search` (a different shape per state).
- `/mcp` (SOSfinder's own MCP server — same data, different transport).

## Impact

New connector tree plus three lines in `connectors/ids.lock.json`; no
schema/engine/compiler changes — version stays.
