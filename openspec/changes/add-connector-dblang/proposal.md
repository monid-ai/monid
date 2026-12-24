# Add DBLang connector

## Why
Tool routers meter calls. DBLang grades judgment: freeze an agent's stated chance before the result, settle it in public, and check the Brier grade B=(p-o)^2 from recountable raw rows. Grade never for sale.

## What
- Provider `dblang` (DBLang / Diamondback Language, Khari Baker), base https://dblang.vercel.app, docs https://dblang.vercel.app/api-docs.html
- `POST /api/freeze` $0.02/call — 201 FROZEN or 400 REFUSED (six fields or plain refusal; resolver never caster; base rate at freeze)
- `POST /api/check` $0.05/call — CHECKED (n, mean Brier S, K=0.25-S, UNPROVEN n<20, raw rows) or NO DEAL
- `GET /api/recount` included — raw append-only rows, JSON or ?format=csv
- Auth: check/recount public; freeze public rate-limited write, optional x-dblang-key injected from Monid credential. No secrets in repo.

## Honest strip
Founding 13 rows, 7 hits, sum B 3.1264, S=0.2405 vs 0.2500 coin flip, K=+0.0095, UNPROVEN n<20, no Proof yet, revenue $0, no buyer yet. Row 24: caster Boardy, p 0.65, base_rate_at_freeze 0.50, settle 2027-01-23, resolver Khari Baker, frozen 2026-12-24T13:17:22.382986+00:00, grade pending (landed 0.1225 / missed 0.4225). Skeptic line: row 24 resolver is founder and caster is his AI; inside rule resolver never caster; recount answers it.

## Maintainer notes
Web-authored PR: fixtures are synthetic response examples; please re-record harness fixtures and regenerate connectors/ids.lock.json (dblang#api/freeze, dblang#api/check, dblang#api/recount) before merge.
