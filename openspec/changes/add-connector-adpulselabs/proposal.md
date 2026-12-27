## Why

AdPulse Labs operates nine browserless Go REST APIs at
`https://api.openagentgateway.shop` covering enterprise and startup job
indexes (Workday, Greenhouse, Ashby, Lever, and a 13-ATS RoleSignal
detector), Google Ads Transparency creatives, website
technology/ad-pixel/DNS SaaS scanning, public business website
enrichment (`/pricing` and `/llms.txt`), and official SEC EDGAR
single-call ticker dossiers. Adding `adpulselabs` as a Monid connector
gives agents synchronous, flat-priced (`$0.0005`–`$0.001`/call) access
to all nine datasets with zero headless-browser latency and free non-2xx
error responses.

## What Changes

Add `connectors/adpulselabs/` with nine synchronous GET endpoints:

| Endpoint ID | Upstream path | Price (USD/call) |
| --- | --- | --- |
| `adpulselabs#workday/jobs` | `GET /workday/jobs` | `$0.001` |
| `adpulselabs#greenhouse/jobs` | `GET /greenhouse/jobs` | `$0.0005` |
| `adpulselabs#ashby/jobs` | `GET /ashby/jobs` | `$0.0005` |
| `adpulselabs#lever/jobs` | `GET /lever/jobs` | `$0.0005` |
| `adpulselabs#rolesignal/jobs` | `GET /rolesignal/jobs` | `$0.001` |
| `adpulselabs#adpulse/search` | `GET /adpulse/search` | `$0.001` |
| `adpulselabs#stackscope/scan` | `GET /stackscope/scan` | `$0.0005` |
| `adpulselabs#sitebrief/enrich` | `GET /sitebrief/enrich` | `$0.001` |
| `adpulselabs#sec/ticker/{symbol}` | `GET /sec/ticker/{symbol}` | `$0.0005` |

- **Provider**: `presets.auth.header("X-Monid-Secret")` on
  `https://api.openagentgateway.shop`, single `default` credit pool
  labelled `"US dollars"`, 45 s timeouts matching the gateway upstream
  budget.
- **Identity**: derived directly from `request.path`; no `endpoint:`
  override.
- **Billing**: all nine endpoints are flat `PER_CALL` (`$0.0005` or
  `$0.001` in the `default` US dollars pool). Non-2xx responses are
  zero-billed by the engine, matching vendor policy (errors are free).
  No response meter is emitted on Monid requests, so there is no
  `consolidate`; both quantities hooks are compiler-synthesized empty.
- **Strict input mirrors**: all query and path parameter schemas are
  `.strict()` with documented vendor bounds and zero schema defaults
  (D25). Cross-field requirements (such as providing `company`, `jobIds`,
  or `searchAllCompanies=true` on Workday/Greenhouse/Ashby/Lever) live in
  `meta.notes`.
- **Provider-level shared fixture chains**: real trimmed, PII-scrubbed
  recordings captured against `https://api.openagentgateway.shop`
  (9 happy-path responses plus recorded 401 unauthorized chains) using
  `{{request.url}}` / `{{request.origin}}` bindings.
- **Errors**: pass through raw (`{"error": "..."}`), no `fromError`.

## Capabilities

- `adpulselabs-connector`.

## Non-goals

- Batch POST `/screen` endpoints and secondary auxiliary routes (can be
  added incrementally in follow-up changes).
- MCP endpoints (`/mcp`), which are transport-level wrappers outside
  REST connector scope.

## Impact

New connector tree under `connectors/adpulselabs/`, nine endpoint IDs
added to `connectors/ids.lock.json`, and this change record. No schema,
compiler, or engine changes; `ENGINE_VERSION` is untouched.
`connectors/categories.ts` is untouched (uses existing leaves `jobs`,
`company-enrichment`, `seo`, `web-extraction`, `equities`,
`government-data`).
