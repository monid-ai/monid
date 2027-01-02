import { defineProvider, presets, Unit, UsageModelKind } from "@shared/core";

/**
 * FeedRows (feedrows.com): public web data as JSON behind one key. This
 * connector carries eight of its endpoints: Facebook post and Page search,
 * the Meta Ad Library, Google's Ads Transparency Center, Naukri and Indeed
 * job search, Instagram reels by topic, and Amazon's ranked lists. All are
 * synchronous GETs with the key in `x-api-key`. Reference: OpenAPI 3.1 at
 * https://feedrows.com/openapi.json.
 *
 * ENVELOPE. Every success answers `{ok, data, next_cursor, meta}`. The
 * caller needs `next_cursor` to page, so the envelope stays. `meta` carries
 * `request_id` beside two account fields, `credits_charged` and
 * `credits_left`; both leave the output (`usage.consolidate`).
 *
 * BILLING: FEEDROWS' RECEIPT SETTLES EVERY RUN. FeedRows meters in its own
 * credits and states what a call cost in `meta.credits_charged`: 1 for a
 * page with rows on each of these eight endpoints, 0 for a successful page
 * without rows. The receipt is the evidence as well as the claim, a leaf
 * `PER_UNIT` in `CREDIT` units, so a zero receipt settles zero; a flat
 * per-call model would bill the empty page after the zero claim is pruned.
 * Errors and timeouts are never charged. An absent receipt counts nothing.
 *
 * ERRORS. `{ok: false, error: {code, message}, meta}`, all free:
 *   - about the question: 400 `invalid_request`, `invalid_cursor`; 404
 *     `not_found`, `private`, `no_data`; 422 `personal_profile`,
 *     `unsupported_link`, `source_closed`;
 *   - the platform did not answer, retryable: 502 `upstream_error`,
 *     `upstream_unreachable`, `upstream_timeout`, `<platform>_refused`;
 *     504 `timeout`;
 *   - about the key that Monid holds: 401 `missing_key`, `invalid_key`; 402
 *     `out_of_credits`; 429 `rate_limited`, `over_capacity`,
 *     `too_many_failures`, `free_limit`; and 503 `service_unavailable`,
 *     `internal_error`. The caller can do nothing about these, so they and
 *     every unknown code become a neutral `provider_unavailable`.
 */
export default defineProvider({
    name: "feedrows",
    meta: {
        displayName: "FeedRows",
        summary: "Public Facebook, Instagram, ad library, job and Amazon " +
            "ranking data as JSON.",
        description: "FeedRows returns public web data as JSON, read live " +
            "when you ask. These endpoints search public Facebook posts and " +
            "Pages, the Meta Ad Library, Google's Ads Transparency Center, " +
            "job listings on Naukri (India) and Indeed (62 countries), " +
            "Instagram reels by topic, and Amazon's Best Sellers and other " +
            "ranked lists in 22 stores. Only what a visitor without a login " +
            "can see: no private groups, no personal profiles. Every " +
            "endpoint is one GET, and every list pages with a cursor.",
        homepageUrl: "https://feedrows.com",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["facebook", "instagram", "jobs", "amazon", "seo"],
        notes: [
            "Lists page with a cursor: while next_cursor is not null, call " +
            "again with cursor set to it, unchanged. The cursor carries the " +
            "search, so send it alone.",
            "Each page with rows is one billed call. A page without rows, " +
            "an error and a timeout cost nothing.",
            "Errors come back as {code, message, retryable}. When retryable " +
            "is true the platform did not answer: send the same call again. " +
            "provider_unavailable comes without retryable: try again later.",
            "Dates in date_from and date_to are a day (2026-11-01) or an " +
            "age (30 days, 2w, 3 months).",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: {
        baseUrl: "https://feedrows.com/api/v1",
        headers: { Accept: "application/json" },
    },
    timeouts: { requestMs: 90_000, runMs: 95_000 },
    usage: {
        credits: {
            default: {
                label: "FeedRows credits",
                description: "FeedRows prepaid credits " +
                    "(https://feedrows.com/pricing)",
            },
        },
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            description: "one credit for a page with rows",
            consumes: { credit: "default", amount: 1 },
        },
        /** One page is one credit at most, on all eight endpoints
         *  (`x-credits` in the OpenAPI file). */
        estimate: () => ({ counts: { CREDIT: 1 } }),
        /** The receipt is the count: see BILLING above. */
        evidence: ({ data, utils }) => {
            const charged = utils.json.optionalNum(
                data.output,
                "$.meta.credits_charged",
            );
            return {
                counts: {
                    ...(charged !== undefined ? { CREDIT: charged } : {}),
                },
            };
        },
        /** The same receipt as the vendor's claim, lifted out of the answer
         *  together with the balance of the key. */
        consolidate: ({ data, utils }) => {
            const charged = utils.json.optionalNum(
                data.output,
                "$.meta.credits_charged",
            );
            const { rest } = utils.json.pluck(
                data.output,
                "$.meta.credits_charged",
            );
            return {
                credits: {
                    ...(charged !== undefined ? { default: charged } : {}),
                },
                output: utils.json.pluck(rest, "$.meta.credits_left").rest,
            };
        },
    },
    output: {
        /** One digestible shape, never the raw body: see ERRORS above. */
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error.code");
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const aboutTheQuestion = [
                "invalid_request",
                "invalid_cursor",
                "not_found",
                "private",
                "no_data",
                "personal_profile",
                "unsupported_link",
                "source_closed",
            ];
            const noAnswer = [
                "upstream_error",
                "upstream_unreachable",
                "upstream_timeout",
                "timeout",
            ];
            const retryable = typeof code === "string" &&
                (noAnswer.includes(code) || code.endsWith("_refused"));
            const known = typeof code === "string" &&
                (retryable || aboutTheQuestion.includes(code));
            return {
                code: known ? code : "provider_unavailable",
                message: !known
                    ? "Service temporarily unavailable. Retry later."
                    : typeof message === "string" && message !== ""
                    ? message.replace(/\/api\/v1\//g, "/")
                    : "FeedRows error",
                ...(known ? { retryable } : {}),
            };
        },
    },
});
