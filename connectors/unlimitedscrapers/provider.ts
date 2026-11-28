import { defineProvider, presets } from "@shared/core";

/**
 * UnlimitedScrapers (unlimitedscrapers.com) — public TikTok data as JSON:
 * profiles, posts, followers, following, videos, comments and replies,
 * music, hashtags, search and the For You feed. Sixteen synchronous GETs on
 * `https://api.unlimitedscrapers.com/v1`, key in `x-api-key` (Bearer also
 * works). Vendor docs: https://unlimitedscrapers.com/docs and the
 * machine-readable https://unlimitedscrapers.com/llms.txt (2026-11-28).
 *
 * ENVELOPE. Every success answers `{ok, data, cursor, has_more,
 * credits_used, credits_remaining, request_id, endpoint, target, meta}` —
 * `data` is an item list, or one object on profile / video / music /
 * hashtag (then cursor null, has_more false). The connector keeps the
 * envelope (the caller needs `cursor` and `has_more` to page) and strips
 * the two billing fields.
 *
 * BILLING (design D26/D27). One pool: UnlimitedScrapers credits, $0.0005
 * each ($0.50 per 1,000, the public card). Every successful TikTok call
 * draws exactly 1 credit — an empty page (`data: []`) is a successful call
 * and draws 1 too; errors (4xx/5xx) draw nothing. Every endpoint is leaf
 * PER_CALL at 1 credit, and the vendor's own meter, `credits_used`, is the
 * claim. Keys on the Unlimited plans report `credits_used: 0`; a zero claim
 * prunes, so the derived fold (1) settles the run.
 *
 * ERRORS. `{ok: false, error: {code, message, retryable}}`; 503s
 * (`upstream_failed`, `timeout`, `auth_unavailable`, `lease_unavailable`)
 * are retryable, 429 `concurrency_limit` means wait ~1 s and retry.
 */
export default defineProvider({
    name: "unlimitedscrapers",
    meta: {
        displayName: "UnlimitedScrapers",
        summary: "Public TikTok data as JSON — profiles, posts, followers, " +
            "videos, comments, music, hashtags, search — $0.0005 per call.",
        description: "UnlimitedScrapers is a TikTok scraper API: $0.0005 " +
            "per successful call (1 credit), errors free. Sixteen GET " +
            "endpoints return clean JSON for public TikTok data: a user's " +
            "profile, posts, followers and following; one video, its " +
            "comments and comment replies; the For You / trending feed; a " +
            "song and the videos using it; keyword search over videos, " +
            "accounts and autocomplete suggestions; and hashtag search, " +
            "hashtag details and hashtag videos. Look users up by username " +
            "or numeric user_id, videos by video_id or URL. List endpoints " +
            "page with an opaque cursor. Only public data; no login.",
        homepageUrl: "https://unlimitedscrapers.com",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "1 credit ($0.0005) per successful call, including a call " +
            "that returns an empty page (data: []). Errors are never " +
            "charged.",
            "List endpoints paginate: while has_more is true and cursor " +
            "is not null, call again with cursor set to the returned " +
            "value, unchanged. Fetch only the pages the task needs; each " +
            "page is a billed call.",
            "Ids (user, video, comment, music, hashtag) are strings of " +
            "digits; missing item fields are null.",
            "A 503 (upstream_failed, timeout, auth_unavailable, " +
            "lease_unavailable) is retryable and not charged; a 429 " +
            "concurrency_limit means too many parallel calls, retry after " +
            "about 1 s.",
            "Typical latency is 1-3 s; a username or short-link lookup " +
            "adds up to a few seconds.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.unlimitedscrapers.com/v1" },
    // The vendor's shared deadline for all upstream attempts is 25 s, plus
    // up to 15 s resolving a username or short link before it starts.
    timeouts: { requestMs: 45_000, runMs: 45_000 },
    usage: {
        /** THE credit system (design D26): UnlimitedScrapers meters ONE
         *  pool of prepaid credits — $0.50 per 1,000, i.e. $0.0005 each —
         *  and every TikTok endpoint draws exactly 1 per success. */
        credits: {
            default: {
                label: "UnlimitedScrapers credits",
                description: "prepaid API credits, $0.0005 each ($0.50 " +
                    "per 1,000); 1 per successful TikTok call",
            },
        },
        /** The vendor's OWN claim (design D27): every success envelope
         *  carries `credits_used` — pluck it (read + strip, one motion) and
         *  claim it when positive. `credits_remaining` is the operator
         *  account's balance, not the caller's business: stripped too. A
         *  0 (Unlimited-plan keys) or absent meter claims nothing, so the
         *  derived fold settles. */
        consolidate: ({ data, utils }) => {
            const used = utils.json.pluck(data.output, "$.credits_used");
            const remaining = utils.json.pluck(
                used.rest,
                "$.credits_remaining",
            );
            return {
                credits: {
                    ...(typeof used.value === "number" && used.value > 0
                        ? { default: used.value }
                        : {}),
                },
                output: remaining.rest,
            };
        },
    },
    output: {
        /** The vendor's error envelope `{ok: false, error: {code, message,
         *  retryable}}` → one digestible shape; the raw body rides along. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            const retryable = utils.json.optionalGet(
                data.output,
                "$.error.retryable",
            );
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "UnlimitedScrapers error",
                ...(typeof code === "string" ? { code } : {}),
                ...(typeof retryable === "boolean" ? { retryable } : {}),
                raw: data.output,
            };
        },
    },
});
