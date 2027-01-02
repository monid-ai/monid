# Proposal: add-connector-chartquery

## Why

ChartQuery (https://www.chartquery.com) — Render charts, diagrams, QR codes and barcodes, and get links to the images. 4 synchronous GET endpoints, one API key, no new engine capability.

## What Changes

- **connectors/chartquery** — 4 endpoints, auth the `x-api-key` header, 60 s timeouts, each sending a fixed `share=true` so the vendor answers JSON links instead of image bytes:
  - `chartquery#v1/chart` (`GET /v1/chart`, `charts`): Render a Chart.js chart and get links to the image. 5 credits.
  - `chartquery#v1/qrcode` (`GET /v1/qrcode`, `charts`): Make a QR code and get links to the image. 3 credits.
  - `chartquery#v1/barcode` (`GET /v1/barcode`, `charts`): Make a barcode (EAN, UPC, Code 128 and more) and get links to the image. 3 credits.
  - `chartquery#v1/diagram` (`GET /v1/diagram`, `charts`): Render a Mermaid, Graphviz, PlantUML or D2 diagram and get links to the image. 5 credits.
- **Billing**: one credit pool (ChartQuery credits); PER_CALL, the amount set per endpoint from the vendor OpenAPI (3 for QR codes and barcodes, 5 for charts and diagrams). The spec says nothing about failed calls; a provider error carries zero usage. No usage receipt, so no `usage.consolidate`.
- Fixtures: `synthetic-` happy and 401 chains, bodies shaped from the vendor's share answer. Replace via `deno task record` when `CHARTQUERY_API_KEY` exists.

## Capabilities

- `chartquery-connector`.

## Impact

New connector tree. No schema/engine contract change — `ENGINE_VERSION` unchanged, no new `Unit`, no new preset, no new hook; one new category leaf, `charts` (charts, diagrams, QR codes and barcodes as images), in `connectors/categories.ts`.
