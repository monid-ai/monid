import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zScrapeBody } from "./schema/inputs.ts";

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
        schema: {
            // the flat page credit covers these formats only; summary, json
            // and brand each add credits upstream, so the binding leaves
            // them out and one page stays one credit
            body: zScrapeBody.extend({
                formats: z.array(z.enum([
                    "markdown",
                    "html",
                    "rawHtml",
                    "links",
                    "structured",
                ])).optional().describe(
                    zScrapeBody.shape.formats.description ?? "",
                ),
            }),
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
