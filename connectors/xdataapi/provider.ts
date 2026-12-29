import { defineProvider, presets } from "@shared/core";

/**
 * xdataapi.io — read-only public X (Twitter) data: search, profiles, tweets,
 * timelines, mentions, threads, replies, quotes, retweeters, followers and
 * X lists. Nineteen synchronous JSON calls on ONE host with ONE `x-api-key`
 * header, so every shared hook lives here.
 *
 * BILLING (https://xdataapi.io/docs/credits, read 2026-12-29): one pool of
 * credits. A tweet or a profile is 1 credit, a retweeter 0.5, a follower,
 * followed account or list member 0.1, a follower id 0.02, and a typeahead
 * call 1. Every endpoint states its own line. Errors are free.
 *
 * Every 2xx reports its own draw in `credits_charged`, which `consolidate`
 * claims. The claim is under the rate card when items come from the vendor's
 * cache, at half price, so `usage.mismatch.derived` is expected there.
 *
 * An empty page settles at zero. The vendor charges 1 credit for an empty
 * search, mentions or quotes call above 100 of them in 24 hours, counted per
 * vendor account. One key serves every caller, so that charge depends on
 * what others sent; it is not claimed (the search1api posture).
 */
export default defineProvider({
    name: "xdataapi",
    meta: {
        displayName: "xdataapi.io",
        summary: "Public X (Twitter) data: search, profiles, tweets, " +
            "timelines, threads, followers and lists.",
        description: "Read-only public X (Twitter) data as synchronous " +
            "JSON: advanced search, profiles, tweets, user timelines, " +
            "mentions, threads, replies, quotes, retweeters, followers, " +
            "following and X lists. Batch calls read up to 100 profiles or " +
            "tweets, or the newest tweets of up to 50 users. Every tweet " +
            "and profile carries the time it was read from X. No posting, " +
            "direct messages, protected accounts, likers, trends or streams.",
        homepageUrl: "https://xdataapi.io",
        docsUrl: "https://xdataapi.io/docs",
        categories: ["twitter"],
        notes: [
            "Billed per item returned. Errors and empty results are free, " +
            "and an item served from the provider's short-lived cache costs " +
            "half.",
            "Counts such as likes, views and followers are those of " +
            "`collected_at`, the time the item was read from X.",
            "HTTP 429 `rate_limited` and 503 are free. The limits are shared " +
            "by every caller, and search has the lowest: wait before a retry, " +
            "and use a batch call or a timeline where one fits.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.xdataapi.io/v1" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        credits: { default: { label: "xdataapi.io credits" } },
        /** `items` is the vendor's count of billable objects: tweets, not
         *  users, in the timelines batch. */
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.num(data.output, "$.items") },
        }),
        /** Claims `credits_charged` for a page with items, and removes it
         *  with `balance_remaining`, the operator's account balance. */
        consolidate: ({ data, utils }) => {
            const charged = utils.json.pluck(data.output, "$.credits_charged");
            const balance = utils.json.pluck(
                charged.rest,
                "$.balance_remaining",
            );
            const items = utils.json.num(data.output, "$.items");
            return {
                credits: {
                    ...(typeof charged.value === "number" && items > 0
                        ? { default: charged.value }
                        : {}),
                },
                output: balance.rest,
            };
        },
    },
    output: {
        /** `{error: {code, message, reason?}, request_id}`. The codes below
         *  are about the operator's account; their vendor message tells the
         *  reader to buy credits or fix a key, which a caller cannot do. */
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error.code");
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const reason = utils.json.optionalGet(
                data.output,
                "$.error.reason",
            );
            if (
                typeof code === "string" &&
                [
                    "missing_key",
                    "invalid_key",
                    "no_credits",
                    "email_not_allowed",
                ].includes(code)
            ) {
                return {
                    message: "xdataapi.io is unavailable for this platform " +
                        "account. The input is not the cause.",
                    error_code: "provider_unavailable",
                };
            }
            return {
                message: typeof message === "string"
                    ? message
                    : "xdataapi.io API error",
                ...(typeof code === "string" ? { error_code: code } : {}),
                ...(typeof reason === "string" ? { reason } : {}),
                raw: data.output,
            };
        },
    },
});
