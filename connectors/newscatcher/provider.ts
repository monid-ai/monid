import { defineProvider, presets } from "@shared/core";

/**
 * NewsCatcher (newscatcherapi.com): a news API for agents. Ranked news
 * search in every language over the last 30 days, every article that
 * matches a boolean query over the last 12 months with an exact total, and
 * every article of one story. Three synchronous GETs on ONE host with ONE
 * `x-api-key` header.
 *
 * Paths keep the product prefix (`/news-api/...`) because the same host
 * also serves NewsCatcher's research agent under `/agent/...`; a later
 * change can add those endpoints without renaming any id here.
 *
 * BILLING: the vendor meters one pool of NewsCatcher credits (NCC), shared
 * by both products (https://www.newscatcherapi.com/docs/get-started/credits-and-pricing
 * and the OpenAPI descriptions, read 2026-12-04): search draws 1, 5 or 10
 * NCC by `effort`; an articles page draws 5 whatever its size; a story
 * draws 1. Only a successful (2xx) request is charged, and a success with
 * no results is still charged. Public top-ups are $25 for 25,000 NCC, but
 * the $/credit conversion is the broker card's, not the doc's. No response
 * carries a meter, so there is no `consolidate`: the derived fold is the
 * bill, and `provider.test.ts` holds the three draws as literals.
 *
 * Timeouts: a high-effort search runs an LLM rerank and is the slowest
 * call (a few seconds); 60 s request / 75 s run leaves room for it.
 */
export default defineProvider({
    name: "newscatcher",
    meta: {
        displayName: "NewsCatcher",
        summary: "News search in every language, exact article counts, " +
            "and full story coverage.",
        description: "News API built for agents. Search the last 30 days " +
            "of news in every language and get the best articles ranked " +
            "and grouped into stories, list every article that matches a " +
            "boolean query over the last 12 months with an exact total " +
            "(for counts, trends and share of voice), and read every " +
            "article of one story with its newsroom count and first and " +
            "latest publication times. Filters by publisher, language, " +
            "country, publisher rank, word count and date.",
        homepageUrl: "https://www.newscatcherapi.com",
        docsUrl: "https://www.newscatcherapi.com/docs/get-started/overview",
        categories: ["news-search"],
        notes: [
            "HTTP 429 from the vendor is the account's rate limit; it is " +
            "returned as provider data and not charged. Wait a few " +
            "seconds, then retry.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.newscatcherapi.com" },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    input: {
        /** The vendor takes each list filter as ONE comma-separated value
         *  and refuses a repeated key with HTTP 422 ("The 'languages'
         *  parameter was sent more than once"; measured live 2026-12-07).
         *  The engine sends arrays as repeated keys, so this generic hook
         *  joins every array leaf before the wire (litescrape's hook,
         *  verbatim). */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: Object.fromEntries(
                Object.entries(data.input.queryParams ?? {}).map((
                    [key, value],
                ) => [key, Array.isArray(value) ? value.join(",") : value]),
            ),
        }),
    },
    usage: {
        /** THE credit system: NewsCatcher meters one pool of credits. */
        credits: {
            default: {
                label: "NewsCatcher credits",
                description: "NewsCatcher credits (NCC); public top-ups " +
                    "are $25 for 25,000. `GET /news-api/subscription` " +
                    "serves the account's live per-call rates",
            },
        },
    },
});
