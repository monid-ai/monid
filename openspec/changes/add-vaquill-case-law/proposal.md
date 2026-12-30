# Proposal: add-vaquill-case-law

## Why

The vaquill connector covers statutes only.
The same API, key and credit pool also serve US case law.

## What Changes

- **connectors/vaquill**: 21 sync endpoints, no engine, shared or config change.

- `vaquill#us/cases/search`
- `vaquill#us/cases/resolve`
- `vaquill#us/cases/{case_id}`
- `vaquill#us/cases/batch`
- `vaquill#us/cases/list`
- `vaquill#us/cases/changes`
- `vaquill#us/cases/{case_id}/citations`
- `vaquill#us/cases/{case_id}/parentheticals`
- `vaquill#us/cases/{case_id}/statutes`
- `vaquill#us/opinions/{opinion_id}`
- `vaquill#us/opinions/batch`
- `vaquill#us/opinions/{opinion_id}/citations`
- `vaquill#us/courts`
- `vaquill#us/courts/{court_id}`
- `vaquill#us/judges`
- `vaquill#us/judges/{judge_id}`
- `vaquill#us/judges/{judge_id}/disclosures`
- `vaquill#us/dockets/list`
- `vaquill#us/dockets/{docket_id}`
- `vaquill#us/oral-arguments/list`
- `vaquill#us/oral-arguments/{argument_id}`

- Vaquill's `creditsConsumed` receipt is the bill, an empty page included,
  as monid-services prod does (!1169, !1379). A receipt of 0, or none,
  bills nothing on every endpoint, the fixed-price reads included.
- Case resolve bills the distinct citations that matched a case, 1 credit
  each, and nothing when Vaquill's receipt is 0. It takes `citations` or
  `text`; a text is held at the citation shapes found in it.
- The batches bill the rows returned; an opinion, a judge's stats and a
  case's statutes bill only when delivered (`bodyUnavailable`, `stats:
  null` and `coverage.complete: false` are refunded).
- Prices follow Vaquill's card of 2026-12-22 (after its 2026-12-17 price
  cut): search 2, resolve 1 per match, list 1, changes 1, batch 1 per case,
  case 1, citations 1, parentheticals 1, case statutes 1, opinion 2,
  opinions batch 2 per opinion, opinion citations 1, judges 1, judge 1
  (+2 stats), disclosures 1, dockets list 2, docket 1, oral arguments list
  1, oral argument 1, courts and court free.
- Not portable here: prod's workspace-only gating of the resolver and the
  free endpoints, its per-workspace rate limits, and its 256 KiB request cap
  on case resolve.
