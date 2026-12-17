import { defineProvider, presets } from "@shared/core";

/**
 * Village (village.ai) — people and company data. Seven synchronous JSON
 * endpoints on ONE wire surface, `https://api.village.ai/v2/<path>`, every
 * one a POST with a JSON body, authenticated by a Village app's secret key
 * sent ALONE in the `secret-key` header (no person, no Bearer token).
 *
 * GLOBAL DATA ONLY. On Monid every caller shares ONE Village key. A secret
 * key sent alone names no person, so Village answers it from its global
 * data only, bills the app's own credit bank, and refuses any call that
 * reads someone's network (401 user_required, scope network 403). The
 * binding closes the same doors before the wire as well:
 *
 *   - both searches always send `scope: "global"`; `scope`, `network_filters`,
 *     `list_filter`, `specific_list_data` and `stream` are not inputs, and
 *     `include_counts` takes `global` only;
 *   - company search results drop `warmth_score` / `warmth_label` (the key
 *     owner's warmth to that company) in `output.fromResponse`;
 *   - the email lookup always sends `search_deeper: true`, which is how
 *     Village skips the private-contact tier.
 *
 * BILLING. Village bills in credits from its published price sheet
 * (https://docs.village.ai/api-reference/price-sheet, 1 credit = $0.02,
 * no price changes before 2027-06-01). Failed calls (any 4xx/5xx) and
 * misses are free. A synchronous response carries NO meter, so there is
 * no `usage.consolidate`: the derived fold IS the bill, and
 * `provider.test.ts` pins every endpoint's draw as a literal. Each
 * endpoint owns its `evidence`, because what bills differs per endpoint
 * (results in `data[]`, a non-null `email`, a non-empty page of posts, a
 * real-time fetch the caller asked for by `mode`).
 *
 * Village's "cached is free" rule cannot be read off a response (nothing
 * in it says whether the profile was fetched live), so the enrich
 * endpoints do not offer Village's default `cached_first` mode: the caller
 * picks `realtime_only` (billed on a hit) or `cached_only` (never billed),
 * and the bill matches Village's in both.
 *
 * No `output.fromError`: Village's errors are problem bodies
 * (`{type, title, status, detail, traceId}`) that already read as a
 * message; they relay verbatim.
 */
export default defineProvider({
    name: "village",
    meta: {
        displayName: "Village",
        summary:
            "Search and enrich people and companies: profiles, emails, LinkedIn posts.",
        description: "Village (village.ai) — people and company data for " +
            "agents: plain-language or structured search over everyone " +
            "Village knows, profile enrichment from a LinkedIn URL, company " +
            "enrichment from a domain or URL, work email lookup, reverse " +
            "email-to-person lookup, and a person's recent LinkedIn posts. " +
            "Every endpoint here answers from Village's global data; " +
            "Village's warm-intro and network features need the caller's " +
            "own Village account and are not offered through Monid.",
        homepageUrl: "https://village.ai",
        docsUrl: "https://docs.village.ai/api-reference/introduction",
        categories: ["people-enrichment", "company-enrichment"],
        notes: [
            "A miss is an error status, not an empty 200: enrichment, " +
            "reverse email lookup and posts answer 404 when nothing is " +
            "found, and nothing is charged.",
            "Errors are problem bodies (type, title, status, detail, " +
            "traceId); a 402 means the shared Village balance is too low " +
            "to start the call.",
            "10,000 calls an hour for the key, shared by every caller; " +
            "over it Village answers 429, with the wait in " +
            "meta.retry_after_seconds and the reset time in " +
            "X-RateLimit-Reset.",
        ],
    },
    // A Village app's secret key, sent alone: Village data, billed to the app.
    auth: { inject: presets.auth.header("secret-key") },
    request: { baseUrl: "https://api.village.ai" },
    // A plain-language search usually takes 20-60 s (complex ones can run
    // longer); real-time enrichment and posts fetch live from upstream.
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        /** THE credit system: Village meters ONE pool of credits per
         *  account, drawn by every credit-consuming endpoint, so the pool
         *  is that unit and the id is `default`. 1 credit = $0.02 on the
         *  published price sheet (the broker card's job, not the doc's). */
        credits: {
            default: {
                label: "Village credits",
                description: "the account's Village credit balance; " +
                    "1 credit = $0.02",
            },
        },
    },
});
