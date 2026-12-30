# Tasks: add-connector-jobspipe

## 1. First round (October 2026, superseded)

- [x] 1.1 Four endpoints on the October card (`v1/jobs/search`,
      `v1/jobs/agentic-search`, `v1/companies/{key}`, `v1/stack/scan`),
      recorded fixtures, review round of PR #98 (2026-10-08)
- [x] 1.2 Superseded by section 2 (design D1): the ids, card, settlement
      and fixtures of the first round are replaced

## 2. Align with production (2026-12-23)

- [x] 2.1 Read production (monid-services `adaptors/jobspipe/`,
      `add-jobspipe-provider`, `v1run.jsonc`, the registry entry) and list
      every difference from the first round
- [x] 2.2 `provider.ts`: base URL with `/v1`, 90 s timeouts, four category
      leaves, `lifecycle.start` (neutral refusals and 429s, refused items
      logged, the `X-Credits-Charged` receipt in state), `consolidate`
      (the receipt claimed, account fields stripped), no `fromError`
      (design D5, D7, D8)
- [x] 2.3 `compensation` leaf in `connectors/categories.ts`
- [x] 2.4 Shared input fragments in `schema/common.ts`; 38 endpoints with
      production's catalog copy, mirrors of the vendor's OpenAPI of
      2026-12-20 and production's input differences (design D2, D3)
- [x] 2.5 Page limits on the wire: binding defaults, the 100 cap in
      `toRequest`, people and queue filled in `toRequest` (design D4)
- [x] 2.6 Per-endpoint evidence on the receipt with the card rule as
      fallback, estimates per design D6, `fromResponse` on the export
      estimate and the contact lookups (design D8)
- [x] 2.7 Synthetic fixtures (`synthetic-` prefix, placeholder people and
      companies) shaped after the published responses and production's
      drill answers; per-endpoint tests: happy, the free and no-receipt
      cases, provider error, schema gate with passing twins, estimates,
      wire bodies (`test-support.ts`), live (gated on `JOBSPIPE_API_KEY`)
- [x] 2.8 `provider.test.ts`: the 38 ids and the rate card as literals,
      shared fns, refusals, 429 waits, `lookups_busy`, refused items,
      receipt order and malformed receipts, FREE never claims, the
      account fields stripped
- [x] 2.9 The 38 ids in `connectors/ids.lock.json`; the first round's
      `test-inputs.json` (no reader) removed
- [x] 2.10 Verify: fmt · lint · check · test · ids:check · version:check ·
      compiler:compile · openspec validate --strict
- [ ] 2.11 `deno task test:live` against a key (owner)
- [ ] 2.12 The host settings of design D10, set on the host (owner)

## 3. Match production after its launch (2026-12-27)

- [x] 3.1 Apply answers without a receipt bills a `draft` or a `choice`,
      nothing when `model` is null; aggregate without a receipt bills only
      when `data` holds a group; notes and usage text say the same
      (design D5)
- [x] 3.2 The apply queue's `filters` take `job_id_or`, `job_ids` and
      `semantic_query`, and a refused key is reported on `filters`
      (design D3)
- [x] 3.3 The phone note no longer says one person can be charged twice;
      the four company endpoints' fixtures carry the receipt in `metadata`,
      the aggregate and answers fixtures the published fields
