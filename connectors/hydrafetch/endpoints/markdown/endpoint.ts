import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMarkdownBody } from "./schema/inputs.ts";

/**
 * `POST /markdown`: one URL as clean Markdown. 1 credit per delivered page;
 * a page that could not be read is a non-2xx error and costs 0. The
 * response's `data.usage.creditsUsed` is the evidence (0 or 1) and the
 * vendor claim.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Markdown",
        summary: "Read any URL as clean, LLM-ready Markdown.",
        description: "Turn one URL into clean Markdown with the page's " +
            "metadata (title, description, language, author, site name, " +
            "published and modified dates, page type, word count) and a " +
            "quality signal (confidence, complete, blocked). JavaScript " +
            "rendering and pages that block plain fetches are handled " +
            "server-side at no extra cost; PDFs and office documents are " +
            "read natively. Options keep only the main content, keep " +
            "document structure, keep inline links, force a browser read, " +
            "wait for the page to settle, read as a phone, or read from the " +
            "US or Germany. 1 credit per page; a page that could not be " +
            "read costs 0.",
        docsUrl: "https://hydrafetch.com/docs/endpoints/scrape",
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/markdown" },
    input: {
        schema: { body: zMarkdownBody },
        toRequest: ({ data, utils }) => {
            const body = data.input.body ?? {};
            return {
                ...data.input,
                body: utils.json.merge(body, {
                    timeout: utils.json.optionalNum(body, "$.timeout") ??
                        80_000,
                }),
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            description: "pages delivered",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { PAGE: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                PAGE: utils.json.num(data.output, "$.data.usage.creditsUsed"),
            },
        }),
    },
});
