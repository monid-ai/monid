import { defineProvider, presets } from "@shared/core";

/**
 * PageParse (pageparse.dev) — PDFs and images to clean Markdown for
 * agents. Authenticated REST against `https://api.pageparse.dev`, auth
 * `Authorization: Bearer pp_live_...`.
 *
 * Catalog surface: `POST /v1/parse/url` (JSON `{url, detail}`). The
 * multipart twin `POST /v1/parse` (file upload) is not exposed: agents
 * on Monid pass links, and the URL endpoint takes the same documents.
 * `GET /v1/usage` is the account's own meter, not a buyer action, so it
 * is not exposed either.
 *
 * Billing: the published price is in dollars ($0.0001 per page;
 * https://pageparse.dev/llms.txt, checked 2026-12-25), so the pool is
 * US dollars (exa / keenable posture). Every 2xx body carries
 * `billed_pages` (the vendor's page count) and `cost_usd` (its dollar
 * receipt). `usage.consolidate` lifts `cost_usd` out of the output and
 * makes it the claim; the per-page fold is the cross-check.
 */
export default defineProvider({
    name: "pageparse",
    meta: {
        displayName: "PageParse",
        summary:
            "Turn a PDF or image link into clean Markdown, tables included. $0.0001 per page.",
        description: "Document parsing for agents: send a public link to " +
            "a PDF or image (scans, screenshots, invoices, receipts, " +
            "papers, forms) and get the whole document back as Markdown " +
            "with headings, paragraphs and tables. Digital PDFs are read " +
            "directly; scanned pages and images go through OCR. $0.0001 " +
            "per page, billed on the pages actually parsed, up to 100 " +
            "pages and 25 MB per request. detail: full adds per-page " +
            "text lines with bounding boxes, table cells and layout " +
            "blocks. Will not read Word, Excel or HTML pages, follow " +
            "logins, or open viewer pages that wrap a file; the link " +
            "must point straight at the PDF or image.",
        homepageUrl: "https://pageparse.dev",
        docsUrl: "https://api.pageparse.dev/docs",
        categories: ["web-extraction"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.pageparse.dev" },
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        /** THE credit system (design D26): published prices are in
         *  dollars, so the pool is US dollars. */
        credits: { default: { label: "US dollars" } },
        /** The vendor's own claim (design D27): `cost_usd` on every 2xx
         *  body is the dollar price of the request. Plucked out of the
         *  output (it is the account's cost, not the buyer's price);
         *  entry omitted when absent so the derived fold settles. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.cost_usd",
            );
            return {
                credits: {
                    ...(typeof value === "number" ? { default: value } : {}),
                },
                output: rest,
            };
        },
    },
});
