import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSitemapBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Sitemap URLs",
        summary: "Discover a site's sitemaps and expand them into a list " +
            "of page URLs.",
        description: "Start from a sitemap, a sitemap index, a plain-text " +
            "URL list, or a site root, and get back every page URL found " +
            "in `links` plus the sitemap files read in `crawled`. From a " +
            "site root the sitemaps are discovered through robots.txt; " +
            "nested sitemap indexes (.xml and .xml.gz) are followed. " +
            "`exclusions` drops URLs matching any pattern — useful to skip " +
            "tag, author, or blog pages before crawling the rest.",
        notes: [
            "At most 15 sitemap files are read per call; a site with more " +
            "returns the URLs of the first 15 (see `crawled`).",
            "A sitemap that fails to load is skipped, not an error: an " +
            "unreachable site returns empty `links`, still charged.",
        ],
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/sitemap" },
    input: { schema: { body: zSitemapBody } },
    usage: {
        /** 1 credit per call: plain HTTP fetches, no browser
         *  (agenty.com/pricing, 2026-12-16). */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "sitemap crawls",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
