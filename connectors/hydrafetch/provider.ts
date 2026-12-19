import { defineProvider, presets } from "@shared/core";

/**
 * Hydrafetch (hydrafetch.com): web data for agents: any URL as clean
 * Markdown, web and news search, site maps, screenshots, brand identity and
 * design tokens, and open jobs read from company career sites. Every
 * endpoint here is ONE synchronous call against
 * `https://api.hydrafetch.com/v1/web`, auth `X-API-Key: <key>`, envelope
 * `{ data }`; errors are non-2xx `{ error: { code, message } }` and cost 0.
 *
 *   - Credits: ONE pool per workspace. A page read is 1 credit whatever it
 *     took to deliver, a screenshot or a brand 5, a styleguide 10, a search
 *     or a news search 1, a map 1, jobs 1 per 10 returned. A failed, blocked or empty
 *     result costs 0.
 *   - `usage.consolidate`: page reads stamp their own draw in
 *     `data.usage.creditsUsed`; the claim is plucked and the whole `usage`
 *     block (it carries the workspace balance) is stripped. Routes without
 *     a receipt settle on the rate card.
 */
export default defineProvider({
    name: "hydrafetch",
    meta: {
        displayName: "Hydrafetch",
        summary: "Web data for agents: pages as clean Markdown, search, " +
            "news, site maps, screenshots, brands and jobs.",
        description: "Clean web data for agents. Read any URL as " +
            "LLM-ready Markdown with page metadata and a quality signal, " +
            "search the web or the news, list a site's URLs, capture a " +
            "screenshot, resolve a company's brand (logos, colours, fonts, " +
            "socials) or its full design system, and search open jobs read " +
            "from company career sites. JavaScript rendering and pages that " +
            "block plain fetches are handled server-side at no extra cost. " +
            "A failed, blocked or empty result is never charged.",
        homepageUrl: "https://hydrafetch.com",
        docsUrl: "https://hydrafetch.com/docs",
        categories: ["web-scraping", "web-search", "web-extraction"],
        notes: [
            "Failed, blocked and empty results cost 0: errors are non-2xx " +
            "and a search, map or job search that finds nothing is free.",
            "Page reads are served from a recent capture when one exists; " +
            "send maxAge: 0 to force a live read at the same price.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://api.hydrafetch.com/v1/web" },
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        credits: {
            default: {
                label: "Hydrafetch credits",
                description: "the workspace's credit balance; each endpoint " +
                    "states its draw",
            },
        },
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.data.usage",
            );
            const used = utils.json.optionalGet(
                value ?? null,
                "$.creditsUsed",
            );
            return {
                credits: {
                    ...(typeof used === "number" ? { default: used } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Hydrafetch API error",
                ...(typeof code === "string" ? { error_code: code } : {}),
                raw: data.output,
            };
        },
    },
});
