import { defineEndpoint } from "@shared/core";
import { zWebScrapePageQueryParams } from "./schema/inputs.ts";

/** GET /web-scraper — Web Page Scraper. */
export default defineEndpoint({
    meta: {
        displayName: "Web Page Scraper",
        summary:
            "Scrape any web page: clean markdown of the content, or structured data with title, links, emails and body text.",
        description:
            "Fetch any public URL and get the page content as clean markdown (`response_type=markdown`) or as JSON with title, meta description, keywords, favicon, social links, all links, emails, phone numbers, images, body text, detected languages and optionally the raw HTML. Set `javascript=true` to render client-side pages in a headless browser first (default false). Suited to reading documentation, articles and product pages, and to feeding pages to an AI agent. To read a whole site use scrappa#web-scraper/crawl, and to list its URLs scrappa#web-scraper/map.",
        docsUrl: "https://scrappa.co/docs/web-scraper/web_scraper",
        categories: ["web-scraping", "web-extraction"],
        notes: [
            "`url` must include the protocol (`https://example.com`). With `response_type=markdown` the body is the markdown text alone, not JSON; `include_html` is ignored then. A markdown body that is itself valid JSON (such as `123`) arrives decoded, and an empty one as null.",
            "The JSON form carries the site's own HTTP status in `site_status_code` and the final URL after redirects in `final_url`, so a site error is not an API error.",
            "`javascript=true` renders the page in a browser first; use it for client-side apps. The default `false` reads the page without running its scripts. Pages that block automated access or need a login are not readable.",
        ],
    },
    request: { method: "GET", path: "/web-scraper" },
    input: {
        schema: {
            queryParams: zWebScrapePageQueryParams,
        },
    },
});
