import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWebCrawlSiteBody } from "./schema/inputs.ts";

/** POST /web-scraper/crawl — Website Crawler. */
export default defineEndpoint({
    meta: {
        displayName: "Website Crawler",
        summary:
            "Crawl a website from a start URL and get up to 100 pages as markdown or HTML in one call.",
        description:
            "Follow the links of a public website from a start URL and get its pages in one request, as markdown or HTML: URL, depth, HTTP status, title, content and links of every page, plus the pages that failed. Limit the crawl by page count, depth and include or exclude path prefixes (`*` matches anything), and optionally include subdomains. The crawl stays on the start host, is bounded to 80 seconds and is not a background job. Suited to ingesting documentation sites and knowledge bases into an AI agent. For a single page use scrappa#web-scraper; to list URLs without fetching them use scrappa#web-scraper/map.",
        docsUrl: "https://scrappa.co/docs/web-scraper-api/web_scraper_crawl",
        categories: ["web-scraping", "web-extraction"],
        notes: [
            "The request is a POST with a JSON body: `url` (required), `limit` (1 to 100 pages), `max_depth` (0 to 3, 0 returns only the start page), `include_paths`, `exclude_paths`, `format` (`markdown` or `html`) and `include_subdomains`. Paths are prefixes; `exclude_paths` wins over `include_paths`.",
            "Billing is per returned page: 1 credit for a page fetched over HTTP and 3 for a page that needed a browser (at most 5 browser pages per request). Failed pages are free, and a crawl where no page works answers 503 and costs nothing. The charge is the `X-Credits-Charged` header; the up-front estimate is one credit per page requested.",
            "`truncated` is true when the time budget or `limit` ended the crawl early. Page content is capped at 300,000 characters (`content_truncated`) and the whole response at 5,000,000.",
        ],
    },
    request: { method: "POST", path: "/web-scraper/crawl" },
    input: {
        schema: {
            body: zWebCrawlSiteBody.extend({
                limit: zWebCrawlSiteBody.shape.limit.unwrap().default(10),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "crawled pages",
            description: "one credit per page fetched over HTTP and three " +
                "per page that needed a browser, up to 100 pages in one call",
            consumes: { credit: "default", amount: 1 },
        },
        /** The hold is the pages the call asks for (`limit`, bound to the
         *  vendor's default of 10 when the caller leaves it out). */
        estimate: ({ data }) => ({
            counts: { PAGE: data.input.body.limit },
        }),
        /** The vendor states the credits it drew (1 per HTTP page, 3 per
         *  browser page). Without the header the returned pages stand in at
         *  one credit each (the HTTP rate: which pages needed a browser is
         *  only known from the header), and `limit` when the body carries
         *  no page list. */
        evidence: ({ data, utils }) => {
            const charged = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.creditsCharged",
            );
            if (typeof charged === "number") {
                return { counts: { PAGE: charged } };
            }
            const pages = utils.json.optionalGet(data.output, "$.data.pages");
            return {
                counts: {
                    PAGE: Array.isArray(pages)
                        ? pages.length
                        : data.input.body.limit,
                },
            };
        },
    },
});
