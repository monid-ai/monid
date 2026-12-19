import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zScrapeBody } from "./schema/inputs.ts";

/**
 * `POST /scrape`: one URL in several formats at once. The binding offers
 * only the formats the page credit covers, so the price stays one credit
 * per delivered page; `data.usage.creditsUsed` is the evidence and claim.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Page",
        summary: "Read one URL as Markdown, HTML, raw HTML, links and the " +
            "page's own structured data.",
        description: "Read one URL and get any mix of clean Markdown, the " +
            "cleaned main-content HTML, the raw HTML as served, every link " +
            "on the page, and the page's own embedded data (JSON-LD, " +
            "microdata, Open Graph), with page metadata and a quality " +
            "signal. Same read options as Scrape Markdown. 1 credit per " +
            "page whatever formats you ask for; a page that could not be " +
            "read costs 0.",
        docsUrl: "https://hydrafetch.com/docs/endpoints/scrape",
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/scrape" },
    input: {
        schema: { body: zScrapeBody },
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
