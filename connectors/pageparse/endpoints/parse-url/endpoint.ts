import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPageParseParseUrlBody } from "./schema/inputs.ts";

/**
 * POST /v1/parse/url — read a PDF or image from a link as Markdown.
 *
 * Usage is a leaf PER_UNIT PAGE model ($0.0001 per page). The
 * page count is not knowable before the download, so the estimate is
 * the one-page floor every successful parse bills; settle trues it up
 * from `billed_pages` (the vendor's own page count) and the `cost_usd`
 * claim. Errors (bad link, unsupported type, too large) are free.
 */
export default defineEndpoint({
    meta: {
        displayName: "PageParse Parse From URL",
        summary:
            "Read a PDF or image from a link and get its full text back as Markdown, with tables.",
        description: "Downloads the document at url and returns it as " +
            "Markdown: headings, paragraphs and tables, in reading " +
            "order. Digital PDFs are read directly; scanned pages and " +
            "images (PNG, JPEG, TIFF, WebP, BMP, GIF) go through OCR. " +
            "The response carries markdown, page_count, billed_pages, " +
            "request_id and processing_ms; pages that could not be read " +
            "are listed in page_errors while the rest are still " +
            "returned. Set detail: full for per-page lines with " +
            "bounding boxes, table cells and layout blocks. Limits: " +
            "100 pages and 25 MB per request. The link must be public " +
            "and point straight at the file (an arxiv /pdf/ link works, " +
            "a Google Drive viewer page does not).",
        docsUrl: "https://api.pageparse.dev/docs",
        categories: ["web-extraction"],
        notes: [
            "$0.0001 per page parsed, same price for markdown and full. " +
            "Errors are free.",
        ],
    },
    request: { method: "POST", path: "/v1/parse/url" },
    input: { schema: { body: zPageParseParseUrlBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 0.0001 },
        },
        /** Floor: a successful parse bills at least one page. */
        estimate: () => ({ counts: { "PAGE": 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                "PAGE": utils.json.num(data.output, "$.billed_pages"),
            },
        }),
    },
});
