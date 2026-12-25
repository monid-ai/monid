import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * ChartQuery (www.chartquery.com). Synchronous GET endpoints against
 * `https://api.chartquery.com`, auth the `x-api-key` header.
 *
 * Every endpoint sends `share=true`, so ChartQuery stores the image and
 * answers JSON links (render, view, embed) instead of image bytes.
 *
 * Billing: ChartQuery bills credits per call, by endpoint (published in
 * each operation of its OpenAPI spec): 3 for a QR code or a barcode, 5 for
 * a chart or a diagram. The spec says nothing about failed calls; as with
 * every PER_CALL connector here, a provider error carries zero usage. No
 * response carries a usage receipt, so there is no `usage.consolidate`.
 * The provider model is the 1-credit default; each endpoint states its
 * own amount.
 */
export default defineProvider({
    name: "chartquery",
    meta: {
        displayName: "ChartQuery",
        summary:
            "Render charts, diagrams, QR codes and barcodes, and get links to the " +
            "images.",
        description:
            "A chart and code image API: render Chart.js charts, Mermaid, " +
            "Graphviz, PlantUML or D2 diagrams, QR codes and barcodes, stored by " +
            "ChartQuery and returned as links (the image, a page showing it, an " +
            "embed iframe). Use it when an agent needs a picture of data or a " +
            "scannable code it can drop into a message, a document or a web page.",
        homepageUrl: "https://www.chartquery.com",
        docsUrl: "https://docs.chartquery.com",
        categories: ["charts"],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.chartquery.com" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        /** THE credit system (design D26): one pool, the vendor's own
         *  credits. No `consolidate`: no response carries a receipt. */
        credits: { default: { label: "ChartQuery credits" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
