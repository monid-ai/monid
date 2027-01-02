# Proposal: add-connector-shapers

## Why

Shapers (`https://shapers.si`) searches for engineers, scientists, and domain builders from public work artifacts — GitHub code and pull requests, OpenAlex papers, ORCID records, USPTO patents, SBIR grants, IETF standards, and government technical reports — rather than resume keywords. Adding it gives Monid agents evidence-backed talent search, contributor profile lookup, and similar open-source repository discovery over three synchronous endpoints.

## What Changes

- **connectors/shapers** — 3 synchronous POST endpoints against `https://shapers.si` with `X-API-Key` header auth:
  - `shapers#find-candidates` (`POST /tools/find_candidates`, `$0.35` per delivered shortlist)
  - `shapers#find-similar-projects` (`POST /tools/find_similar_projects`, `$0.10` per delivered similar-projects response)
  - `shapers#get-profile` (`POST /tools/get_profile`, `$0.10` per resolved contributor profile)
- Monid estimates usage in USD at the [public x402 rates](https://shapers.si/tools/listing). API keys use [workspace credits](https://shapers.si/pricing) at 15 for a search, 3 for similar projects and 2 for a profile.
- **Zero-usage-on-empty / error semantics**: empty deliveries (`candidates: []`, `projects: []`, `total_count: 0`, `coverage: "not_covered" | "enrichment_unavailable"`), in-body `isError: true`, and HTTP non-2xx responses (including 404 contributor misses) settle at zero (`RESULT: 0` / `{credits: {}, evidence: {}}`).
- **connectors/ids.lock.json** updated with the 3 new endpoint IDs.

## Capabilities

- `shapers-connector`

## Impact

- New connector tree under `connectors/shapers/` and updated `connectors/ids.lock.json`.
- No engine, core schema, or category taxonomy changes required (`people-enrichment`, `academic-search`, and `web-search` leaf categories already exist).
