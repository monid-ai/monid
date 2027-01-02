import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWebExtractQueryParams } from "./schema/inputs.ts";

/**
 * Desearch `GET /web/extract` — one public URL as text, Markdown or HTML.
 *
 * Rate card (https://api.desearch.ai/pricing.json, read 2026-12-08): "Web
 * Crawl" $0.50 per 1,000 pages ($0.0005 per page) when `js` is not true,
 * "Web Crawl JS" $1.50 per 1,000 pages ($0.0015) with `js=true`. Modeled
 * as a COMPOSITE: the flat page fee plus a `js_render` surcharge of
 * $0.001 counted when `js` is "true". A page that cannot be served answers
 * non-2xx with an `error_code` and is not charged.
 *
 * The body is plain text (text/plain, text/markdown or text/html), so the
 * cost claim exists only in headers: the derived fold is the bill.
 */
export default defineEndpoint({
    meta: {
        displayName: "Desearch Extract",
        summary: "Fetch a public URL and return its content as text, " +
            "Markdown or HTML.",
        description: "Fetch one public URL and return its content as a " +
            "string. `format=text` (default) returns the page's main " +
            "content the way reader views do; add `full_page=true` for " +
            "all visible text. `format=markdown` keeps headings, lists, " +
            "tables and code. `format=html` returns the HTML. Set " +
            "`js=true` for pages built by JavaScript (headless browser, " +
            "higher price), optionally with `wait` in milliseconds. A " +
            "page that cannot be fetched returns an error and costs " +
            "nothing. To find URLs first use `desearch#web`.",
        docsUrl: "https://www.desearch.ai/docs/api-reference/get-web-extract",
        categories: ["web-scraping"],
        notes: [
            "$0.0005 per page; $0.0015 per page with js=true. Pages that " +
            "cannot be served are not charged.",
        ],
    },
    request: { method: "GET", path: "/web/extract" },
    input: { schema: { queryParams: zWebExtractQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                page: {
                    kind: UsageModelKind.PER_CALL,
                    // $0.50 / 1,000 pages (pricing.json "Web Crawl")
                    consumes: { credit: "default", amount: 0.0005 },
                    label: "page",
                    description: "one page fetched",
                },
                js_render: {
                    kind: UsageModelKind.PER_UNIT,
                    // "Web Crawl JS" $1.50 / 1,000 minus the $0.50 page fee
                    consumes: { credit: "default", amount: 0.001 },
                    unit: Unit.PAGE,
                    label: "browser rendering",
                    description: "surcharge for a page fetched with js=true",
                },
            },
        },
        estimate: ({ data }) => ({
            counts: data.input.queryParams.js === "true"
                ? { js_render: 1 }
                : {},
        }),
        evidence: ({ data }) => ({
            counts: data.input.queryParams.js === "true"
                ? { js_render: 1 }
                : {},
        }),
    },
});
