# Proposal: add-vaquill-case-law

## Why

The vaquill connector covers statutes only.
The same API, key and credit pool also serve US case law.

## What Changes

- **connectors/vaquill**: 20 sync endpoints, no engine, shared or config change.

- `vaquill#us/cases/search`
- `vaquill#us/cases/resolve`
- `vaquill#us/cases/{case_id}`
- `vaquill#us/cases/batch`
- `vaquill#us/cases/list`
- `vaquill#us/cases/changes`
- `vaquill#us/cases/{case_id}/citations`
- `vaquill#us/cases/{case_id}/parentheticals`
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

- Pages with no rows and citations that match no case are free to the caller.
- `includeStatus` and `text` on resolve, and `include=stats` on judges, are left out because their extra price cannot be estimated from the input.
