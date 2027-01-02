import { defineProvider, presets } from "@shared/core";

/**
 * Village (village.ai) — people and company data. Synchronous JSON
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
 *     Village skips the private-contact tier;
 *   - the people finders (`/v2/people/employees`, `/alumni`, `/find`, ...)
 *     and the overlap check take no scope: they read global data only.
 *
 * BILLING. Village bills in credits from its published price sheet
 * (https://docs.village.ai/api-reference/price-sheet, 1 credit = $0.02,
 * no price changes before 2027-06-01). Failed calls (any 4xx/5xx) and
 * misses are free. A synchronous response carries NO meter, so there is
 * no `usage.consolidate`: the derived fold IS the bill, and
 * `provider.test.ts` pins every endpoint's draw as a literal. Each
 * endpoint owns its `evidence`, because what bills differs per endpoint
 * (results in `data[]`, a non-null `email`, `overlapped: true`, a real-time
 * fetch the caller asked for by `mode`).
 *
 * Village's "cached is free" rule cannot be read off a response (nothing
 * in it says whether the profile was fetched live), so the enrich
 * endpoints do not offer Village's default `cached_first` mode: the caller
 * picks `realtime_only` (billed on a hit) or `cached_only` (never billed),
 * and the bill matches Village's in both.
 *
 * No `output.fromError`: Village's errors are nested problem bodies
 * (`{error: {type, title, status, detail, trace_id, meta?}, metadata:
 * {request_id, timestamp}}`) that already read as a message; the credit
 * meter's 402 is flat (`{error: "insufficient_credits", message, payer,
 * topup_url, credits_left, endpoint}`). Both relay verbatim, and no hook
 * reads them: the engine zero-bills every non-2xx before any hook runs.
 */
export default defineProvider({
    name: "village",
    meta: {
        displayName: "Village",
        summary:
            "Find, search and enrich people and companies: profiles, firmographics, emails.",
        description: "Village (village.ai) — people and company data for " +
            "agents: plain-language or structured search over everyone " +
            "Village knows, fast finders for one question (a company's " +
            "employees, decision makers, hiring managers, recruiters, " +
            "founders and former employees, a school's students and " +
            "alumni, a person's colleagues, whether two people " +
            "overlapped), profile enrichment from a LinkedIn URL, company " +
            "enrichment from a domain or URL, work email lookup, and " +
            "reverse email-to-person lookup. " +
            "Every endpoint here answers from Village's global data; " +
            "Village's warm-intro and network features need the caller's " +
            "own Village account and are not offered through Monid.",
        homepageUrl: "https://village.ai",
        docsUrl: "https://docs.village.ai/api-reference/introduction",
        categories: ["people-enrichment", "company-enrichment"],
        notes: [
            "A miss is an error status, not an empty 200: enrichment, " +
            "and reverse email lookup answer 404 when nothing is " +
            "found, and nothing is charged. A finder answers 404 when " +
            "Village does not hold the company, school or person, and an " +
            "empty 200 when nobody matches; both are free.",
            "Errors are nested: {error: {type, title, status, detail, " +
            "trace_id, meta?}, metadata: {request_id, timestamp}}. The one " +
            "flat body is a 402 from the credit meter: {error: " +
            '"insufficient_credits", message, payer, topup_url, ' +
            "credits_left, endpoint}, meaning the shared Village balance " +
            "(or a spending limit) is too low to start the call.",
            "10,000 calls an hour for the key, shared by every caller; " +
            "over it Village answers 429 with Retry-After (also in " +
            "error.meta.retry_after_seconds).",
        ],
    },
    // A Village app's secret key, sent alone: Village data, billed to the app.
    auth: { inject: presets.auth.header("secret-key") },
    request: { baseUrl: "https://api.village.ai" },
    // A plain-language search usually takes 20-60 s (complex ones can run
    // longer); real-time enrichment fetches live from upstream.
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
