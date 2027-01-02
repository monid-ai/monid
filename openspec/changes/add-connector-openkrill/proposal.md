# add-connector-openkrill

## Why

The catalog gains flat-price checks of public web pages, vulnerability triage,
job board reads and US public records.

## What changes

A new `openkrill` provider with 16 synchronous endpoints. Connector only:
no engine or schema change.

| Endpoint | Request | USD per call |
| --- | --- | --- |
| `openkrill#site/ai-crawler-access` | `POST /site-check/tools/check_ai_crawler_access` | 0.002 |
| `openkrill#geo/citation-score` | `POST /seo-audit/tools/score_page_citation` | 0.002 |
| `openkrill#jobs/company` | `POST /company-jobs/tools/find_company_jobs` | 0.00015 |
| `openkrill#security/cves` | `POST /cve/tools/check_cves` | 0.002 |
| `openkrill#security/dependency-triage` | `POST /cve/tools/triage_dependencies` | 0.002 |
| `openkrill#domain/registration` | `POST /mailcheck/tools/lookup_domain_registration` | 0.002 |
| `openkrill#security/recently-exploited` | `POST /cve/tools/list_recent_kev` | 0.002 |
| `openkrill#site/landing-page` | `POST /site-check/tools/landing_page_check` | 0.002 |
| `openkrill#site/page-tags` | `POST /site-check/tools/check_page_tags` | 0.002 |
| `openkrill#site/trace-redirects` | `POST /site-check/tools/trace_redirects` | 0.002 |
| `openkrill#jobs/remote` | `POST /remote-jobs/tools/find_remote_jobs` | 0.00015 |
| `openkrill#seo/audit-page` | `POST /seo-audit/tools/audit_page` | 0.00015 |
| `openkrill#seo/audit-site` | `POST /seo-audit/tools/audit_site` | 0.03 |
| `openkrill#us/class-action-settlements` | `POST /settlements/tools/find_settlements` | 0.002 |
| `openkrill#us/vehicle-recalls` | `POST /cars/tools/list_recalls` | 0.002 |
| `openkrill#us/vehicle-report` | `POST /cars/tools/get_vehicle_report` | 0.002 |

No endpoint looks up people.
