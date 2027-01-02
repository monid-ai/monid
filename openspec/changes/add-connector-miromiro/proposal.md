# Proposal: add-connector-miromiro

## Why

MiroMiro (miromiro.app) reads the design of a public web page: one section
as code (Tailwind, HTML + CSS, React, Vue, or an importable Elementor
template / Shopify section), a whole page as code, the brand, the design
tokens, a DESIGN.md file for coding agents, and the media the page uses
(images, SVGs, fonts, videos, audio, Lottie). Agents mostly reach it today
through its own MCP server; a connector puts the same surface in
`discover` next to the web-extraction providers already in the catalog.

Everything it needs exists: twelve synchronous GETs with scalar query
params, Bearer auth, and a vendor that reports its own charge on every JSON
response. No engine, schema, compiler or category change.

## What Changes

- **connectors/miromiro**: 12 endpoints, `presets.auth.bearer()`, baseUrl
  `https://miromiro.app/api/v1`, ONE credit pool (`default`, MiroMiro API
  credits) declared on the provider, ids derived from the wire path.

  | id (`miromiro#` +) | upstream | list rate (credits) |
  | --- | --- | --- |
  | `code` | `GET /code` | 10 (+5 with render) |
  | `site/pages` | `GET /site/pages` | 0 |
  | `site/page` | `GET /site/page` | 30 per page |
  | `brand` | `GET /brand` | 10 (+5) |
  | `extract` | `GET /extract` | 10 (+5) |
  | `design-md` | `GET /design-md` | 20 (+5) |
  | `images` / `svg` / `videos` / `audio` | `GET /<name>` | 1 (+5) |
  | `fonts` | `GET /fonts` | 5 (+5) |
  | `lottie` | `GET /lottie` | 3 (+5) |

- **Billing is the vendor's own count.** Every JSON success carries
  `usage.creditsSpent`: the list rate, plus 5 when `render=true` actually
  ran a browser, 0 when the vendor's 24-hour cache served the call, 0 for
  the follow-up call that finishes an incomplete `site/page`. So every
  endpoint meters `PER_UNIT` in `CREDIT` (1 pool credit each) and its
  evidence IS that number: the settle never bills a credit the vendor did
  not charge. The estimate is the list rate read from the request (render
  included). The provider evidence is a strict read: a JSON success
  without the count fails loudly instead of settling at zero.
- **Text formats settle at the list rate.** `extract` (`format=css`,
  `tailwind`, `dtcg`) and `design-md` (`format=md`) return the file itself;
  the vendor reports the charge only in `X-Quota-*` headers, which the
  envelope does not carry. Those two endpoints own an evidence fn that
  reads `creditsSpent` when present and falls back to the list rate.
- **The account envelope never leaves.** The rest of `usage`
  (`creditsThisMonth`, `monthlyLimit`, `remaining`, `packCredits`,
  `warning`, `topUpUrl`) describes the operator's MiroMiro account,
  including a signed link that tops it up. The provider `consolidate`
  strips the whole object. `fromError` relays the vendor's message and
  `data.code`, except for the account-side codes (`invalid_api_key`,
  `billing_issue`, `quota_exceeded`, `key_limit_reached`,
  `site_requires_plan`), whose messages describe the operator's plan and
  carry the same link: those get a fixed message and `raw` without
  `message` / `statusMessage`.
- **Recorded fixtures.** Every happy chain is a live recording (2026-12-11,
  `deno task record`, trimmed), with the account figures in `usage`
  replaced by placeholders; `creditsSpent` is as recorded.

## Capabilities

- `miromiro-connector`.

## Non-goals

- **No `/account`**: it reads the operator's own balance.
- **No `access_key` query auth**: the vendor also accepts the key as a
  query param; the connector uses the header only.
- **No async protocol**: every endpoint answers inline. A `site/page` that
  does not finish in one call answers `complete: false` with `pending`; the
  caller repeats the call (free) rather than the engine polling.

## Impact

New connector tree plus 12 lines in `connectors/ids.lock.json`.
Connector-only: no engine bump, no new `Unit`, preset or category leaf
(`web-extraction`, `company-enrichment` exist).
