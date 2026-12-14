import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPdfTablesBody } from "./schema/inputs.ts";
import { zPdfTablesOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/pdf-tables — PDF tables and fields.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * usage.evidence are inherited leaf-wise from the apify provider; the
 * actor id is baked into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes two charge events, the one-time
 * `apify-actor-start` and the primary `pdf` event. Both are modeled
 * (design D29) at the Business-tier (GOLD) rates read from
 * `GET /v2/acts/AdmiralCapy~pdf-tables` pricingInfos on 2026-12-05.
 */
export default defineEndpoint({
    meta: {
        displayName: "PDF Tables and Fields",
        summary:
            "Tables turned into rows with named columns and document fields.",
        description:
            "Reads each direct PDF link and returns one row per table row with " +
            "the columns you name kept under your names, plus any document " +
            "fields you ask for by label or pattern. No OCR.",
        docsUrl: "https://apify.com/admiralcapy/pdf-tables",
        categories: ["document-extraction"],
        notes: [
            "Scanned files, links that are not PDFs, oversized files and documents with no tables are free.",
            "Up to 200 links in one run; a PDF bills once when it produces at least one table row or field.",
            "Uploaded files are not part of this listing; pass direct PDF links.",
        ],
    },
    endpoint: "/admiralcapy/pdf-tables",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~pdf-tables/runs",
    },
    input: {
        schema: {
            body: zPdfTablesBody.required({ pdfUrls: true }),
        },
    },
    output: { schema: zPdfTablesOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-05
                    consumes: { credit: "default", amount: 0.00005 },
                },
                pdf: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "PDFs",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-05
                    consumes: { credit: "default", amount: 0.007 },
                },
            },
        },
        // Estimate 0 rows before the run (the billed row count is known
        // only after it): avoids an over-hold on a long list.
        estimate: () => ({
            counts: {
                pdf: 0,
            },
        }),
    },
});
