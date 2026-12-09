import { defineEndpoint } from "@shared/core";
import { zWebMapSiteQueryParams } from "./schema/inputs.ts";

/** GET /web-scraper/map — Website URL Map. */
export default defineEndpoint({
    meta: {
        displayName: "Website URL Map",
        summary:
            "List the URLs of a website from its sitemaps or home-page links, with last-modified dates and priorities.",
        description:
            "List the URLs of a public website. The API reads the Sitemap lines of robots.txt, then /sitemap.xml and /sitemap_index.xml, and follows sitemap indexes two levels deep; a site without a sitemap falls back to the links of its home page. Each URL has lastmod, changefreq, priority and source. Filter with `search` and `include_subdomains`. Suited to site audits and to choosing pages before scraping them with scrappa#web-scraper or scrappa#web-scraper/crawl.",
        docsUrl: "https://scrappa.co/docs/web-scraper-api/web_scraper_map",
        categories: ["web-scraping", "seo"],
        notes: [
            "`url` is the site root with protocol. `limit` caps the list; `total_found` counts after the filters and `truncated` says whether `limit` cut the list. robots.txt Disallow rules are not applied, and compressed .xml.gz sitemaps are not read.",
            "A site without any URL answers 404 and costs nothing.",
        ],
    },
    request: { method: "GET", path: "/web-scraper/map" },
    input: {
        schema: {
            queryParams: zWebMapSiteQueryParams,
        },
    },
});
