import { defineProvider, presets } from "@shared/core";

/**
 * Agenty (agenty.com) — web scraping and browser rendering for agents.
 * Seven synchronous JSON endpoints on ONE wire surface,
 * `POST https://api.agenty.ai/v1/<path>`, Bearer auth, the input as the
 * JSON body. Results come back inline; nothing polls.
 *
 * BILLING (design D26). Agenty meters every account in ONE pool of page
 * credits at a fixed per-request rate (https://agenty.com/pricing,
 * checked 2026-12-16): 1 credit for a plain HTTP fetch, 5 for a page
 * rendered in a real browser. Only successful (2xx) requests are charged.
 * The vendor reports the charge in the `X-Credits-Charged` RESPONSE
 * HEADER, never in the body, so there is no `usage.consolidate`: the
 * derived fold is the whole settle (clay/pdl posture), and every endpoint
 * pins its published rate.
 *
 * Errors are `{ message }` bodies with a real non-2xx status (400 for a
 * bad body or a page the browser could not load, 401 for a bad key, 402
 * once the plan's credits are used up, 429 over the per-minute limit);
 * `output.fromError` digests them. No `toRequest`: the wire is the schema.
 */
export default defineProvider({
    name: "agenty",
    meta: {
        displayName: "Agenty",
        summary: "Web scraping in a real browser: Markdown, HTML, links, " +
            "fields, sitemaps, redirects, and emails.",
        description: "Agenty's browser rendering API for agents — load any " +
            "public URL in a real browser (JavaScript executed, ads and " +
            "trackers blocked, optional proxy by country) and get back " +
            "clean Markdown, the rendered HTML, every link with its anchor " +
            "text and section, or the fields you name by CSS selector. " +
            "Also discovers and expands a site's sitemaps into a URL list, " +
            "traces a URL's redirect chain hop by hop, and collects the " +
            "email addresses published on up to ten pages in one call.",
        homepageUrl: "https://www.agenty.com",
        docsUrl: "https://github.com/Agenty/agenty-mcp/blob/main/skills/" +
            "agenty/SKILL.md",
        categories: ["web-scraping"],
        notes: [
            "Only successful requests are charged; a page the browser " +
            "could not load answers 400 with the page's status in the " +
            "message (for example 'Status: 403') and costs nothing.",
            "Rendered pages are cached by Agenty for up to 24 hours, so a " +
            "repeated request for the same URL and options can return the " +
            "earlier copy.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.agenty.ai/v1" },
    // A browser navigation is capped at 60s by the vendor schema
    // (goToOptions.timeout); the rest is render and transfer headroom.
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    usage: {
        /** THE credit system: Agenty meters ONE pool of page credits per
         *  account (jobs and API requests draw from the same balance), so
         *  the pool is that unit and the id is `default`. */
        credits: {
            default: {
                label: "Agenty page credits",
                description: "the account's page credit balance; each " +
                    "endpoint states its published draw",
            },
        },
    },
    output: {
        /** THE error-digestion hook: Agenty errors are real non-2xx
         *  `{ message }` bodies (validation failures included). The raw
         *  body rides under `raw` — digest, never hide. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(data.output, "$.message");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Agenty API error",
                raw: data.output,
            };
        },
    },
});
