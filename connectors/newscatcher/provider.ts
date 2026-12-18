import { defineProvider, presets } from "@shared/core";

/**
 * NewsCatcher (newscatcherapi.com): a news API for agents. Ranked news
 * search in every language over the last 30 days, grouped into stories.
 * NewsCatcher lists only its search endpoint on Monid, because the
 * operating key is shared by every Monid user: ONE synchronous GET on ONE
 * host with ONE `x-api-key` header.
 *
 * The path keeps the product prefix (`/news-api/...`) because the same
 * host serves NewsCatcher's other APIs; a later change can add endpoints
 * without renaming this id.
 *
 * BILLING: the vendor meters one pool of NewsCatcher credits (NCC)
 * (https://www.newscatcherapi.com/docs/get-started/credits-and-pricing,
 * read 2026-12-04): search draws 1, 5 or 10 NCC by the requested `effort`.
 * Only a successful (2xx) request is charged, and a success with no
 * results is still charged. Public top-ups are $25 for 25,000 NCC, but the
 * $/credit conversion is the broker card's, not the doc's. No response
 * carries a meter, so there is no `consolidate`: the derived fold is the
 * bill, and `provider.test.ts` holds the draw as a literal.
 *
 * Timeouts: a high-effort search runs an LLM rerank and is the slowest
 * call (a few seconds); 60 s request / 75 s run leaves room for it.
 */
export default defineProvider({
    name: "newscatcher",
    meta: {
        displayName: "NewsCatcher",
        summary: "Ranked news search in every language, grouped into " +
            "stories.",
        description: "News API built for agents. Search the last 30 days " +
            "of news in every language and get the best articles ranked " +
            "by relevance, publisher authority, coverage and freshness, " +
            "grouped into stories with newsroom counts. Choose how much " +
            "ranking work runs with `effort`, and filter by publisher, " +
            "language, country, minimum newsroom count and time window.",
        homepageUrl: "https://www.newscatcherapi.com",
        docsUrl: "https://www.newscatcherapi.com/docs/get-started/overview",
        categories: ["news-search"],
        notes: [
            "Monid's NewsCatcher key allows 100 searches a second for " +
            "each effort level, with no shared cap and no daily limit " +
            "(`GET /news-api/subscription`, `requests_per_second`).",
            "HTTP 429 from the vendor is that rate limit; it carries " +
            "`Retry-After`, is returned as provider data and is not " +
            "charged. Wait the seconds it names, then retry.",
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
