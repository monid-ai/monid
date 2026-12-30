import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMapBody } from "./schema/inputs.ts";

/**
 * `POST /map`: 1 credit when the map finds at least one URL; a site with
 * none costs 0. No meter in the response, so the evidence is that 0|1.
 */
export default defineEndpoint({
    meta: {
        displayName: "Map a Site",
        summary: "List a website's URLs, fast, without reading the pages.",
        description: "List the URLs of a website from its published page " +
            "list and the links on its start page, up to 5,000 per call, " +
            "each with its last-modified date when the site gives one. " +
            "Filter by a search term, include subdomains, fold query-string " +
            "variants, sort newest or oldest first, and page through large " +
            "archives with before or offset. Read the pages you need with " +
            "Scrape Markdown. 1 credit per call; a site with no URLs found " +
            "costs 0.",
        docsUrl: "https://hydrafetch.com/docs/endpoints/map",
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/map" },
    input: { schema: { body: zMapBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "maps",
            description: "maps that found at least one URL",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.len(data.output, "$.data.links") > 0 ? 1 : 0,
            },
        }),
    },
});
