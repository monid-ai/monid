import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * THE one place the API origin lives: the public API's v2, the same host
 * and behaviour every UnlimitedScrapers customer gets. v2 returns every
 * field TikTok sends for each item (v1, its compact cleaned shape, is
 * frozen; v2 is the same 15 endpoints, params, envelope, paging and
 * errors). Monid's key belongs to a Monid account there. Swap this value to
 * repoint every endpoint (fixtures bind `{{request.url}}`, so tests need no
 * edit).
 */
const BASE_URL = "https://api.unlimitedscrapers.com/v2";

/**
 * UnlimitedScrapers (unlimitedscrapers.com) — public TikTok data as JSON:
 * profiles, posts, followers, following, videos, comments and replies,
 * music, hashtags and search. Fifteen synchronous GETs, key in
 * `x-api-key`. Vendor docs: https://unlimitedscrapers.com/docs, the
 * machine-readable https://unlimitedscrapers.com/llms.txt and the OpenAPI
 * 3.1 spec https://api.unlimitedscrapers.com/openapi.json; changes are
 * announced at https://unlimitedscrapers.com/changelog.
 *
 * ENVELOPE. Every success answers `{ok, data, cursor, has_more,
 * credits_used, request_id, endpoint, target, meta}` — `data` is an item
 * list, or one object on profile / video / music / hashtag (then cursor
 * null, has_more false). By default (v2 `fields=full`) each item is
 * TikTok's own object, every field kept, plus the vendor's `id`/`url`;
 * TikTok's other top-level fields ride in `meta.tiktok`. `fields=clean`
 * gives the compact v1 shape, `raw=true` TikTok's whole answer. The
 * connector keeps the envelope (the caller needs `cursor` and `has_more`
 * to page) and strips the billing fields (`credits_used`, and
 * `credits_remaining` should it appear).
 *
 * BILLING. A flat $0.0005 per successful call on all fifteen endpoints
 * ($0.50 per 1,000), empty results included (`data: []` is a successful
 * answer the vendor bills); errors — 4xx, 404 not_found and 5xx — are
 * free (the engine zero-bills every non-2xx). The pool is US dollars and
 * the model is PER_CALL at $0.0005 (the keenable posture): the bill is the
 * derived fold, never the vendor's meter. `credits_used` counts the
 * vendor's own credits on Monid's account (1 per success on the Monid
 * account's prepaid price, $0.50 per 1,000 — the same $0.0005), which is
 * the vendor's ledger with Monid, not what the buyer owes: it leaves the
 * output and the claim stays empty. SOURCE: the vendor's Monid price,
 * agreed 2026-12-14 for PR #308 (no public page prices Monid's account).
 *
 * ERRORS. `{ok: false, error: {code, message, retryable}, request_id}`.
 * Retryable: 503 `upstream_failed` / `timeout` (the vendor already retried
 * on fresh routes; Retry-After). Final, not retryable, all free:
 * 400 `bad_request`; 401 `invalid_api_key`; 402 `insufficient_credits`
 * (the account is out of credits — top up, then call again; Monid's
 * account may run negative, so this should not happen); 403
 * `account_suspended`, `following_hidden` / `followers_hidden` (the user
 * hides that list); 404 `not_found` (no such user, video, comment, sound
 * or hashtag; deleted; a private, suspended or audience-restricted
 * account; posts hidden from signed-out viewers; a hashtag name with no
 * exact match). Non-2xx is zero-billed by the engine.
 */
export default defineProvider({
    name: "unlimitedscrapers",
    meta: {
        displayName: "UnlimitedScrapers",
        summary: "Public TikTok data as JSON — profiles, posts, followers, " +
            "videos, comments, music, hashtags, search — with every field " +
            "TikTok returns, $0.0005 per call.",
        description: "UnlimitedScrapers is a TikTok scraper API: $0.0005 " +
            "per successful call on every endpoint, errors free. Fifteen " +
            "GET endpoints return public TikTok data with every field " +
            "TikTok sends for each item: a user's profile, posts, " +
            "followers and following; one video, its comments and comment " +
            "replies; a sound and the videos using it; keyword search over " +
            "videos, accounts and autocomplete suggestions; and hashtag " +
            "search, hashtag details and hashtag videos. Items are " +
            "TikTok's own objects (play and download URLs, mentions, " +
            "location, ad and AI labels, duet/stitch settings, captions " +
            "and more) with an id and url added; fields=clean returns a " +
            "compact shape instead. Look users up by username or numeric " +
            "user_id, videos by video_id or URL. List endpoints page with " +
            "an opaque cursor. Only public data; no login.",
        homepageUrl: "https://unlimitedscrapers.com",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "$0.0005 per successful call on every endpoint, empty results " +
            "(data: []) included. Errors cost nothing: 4xx, 404 not_found " +
            "and 5xx.",
            "Items are TikTok's own objects with every field TikTok " +
            "returns (large: a 30-post page is about 2.8 MB). Pass " +
            "fields=clean for a compact shape (about 40 KB for the same " +
            "page) when ids, text, counts, author, music and url are " +
            "enough; raw=true returns TikTok's whole answer.",
            "List endpoints paginate: while has_more is true and cursor " +
            "is not null, call again with cursor set to the returned " +
            "value, unchanged. Fetch only the pages the task needs; each " +
            "page is a billed call.",
            "Ids are strings, except a sound's own numeric music.id " +
            "(up to 19 digits): read music.id_str.",
            "A 503 (upstream_failed, timeout) is retryable and not " +
            "charged.",
            "Final answers, not retryable and not charged: 402 " +
            "insufficient_credits, 403 following_hidden / " +
            "followers_hidden (the user hides that list), 404 not_found.",
            "Typical latency is 1-4 s per call (username and URL lookups " +
            "included).",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: BASE_URL },
    // The vendor's shared deadline for all upstream attempts is 25 s, plus
    // up to 15 s resolving a username or short link before it starts.
    // v2 bodies are large (a 30-post page is ~2.8 MB, ~570 KB gzipped).
    timeouts: { requestMs: 45_000, runMs: 45_000 },
    usage: {
        /** THE credit system (design D26 / D9): the price is in dollars, so
         *  the pool is USD (exa, keenable). One flat line for every
         *  endpoint: $0.0005 per successful call. */
        credits: { default: { label: "US dollars" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.0005 },
        },
        /** The vendor's `credits_used` (and `credits_remaining`, should it
         *  ever ride along) is Monid's account state with the vendor, so it
         *  leaves the output here. The claim stays EMPTY: those are the
         *  vendor's credits, not dollars, so the derived fold ($0.0005 per
         *  2xx) settles (keenable posture). `pluck` is exact: only the
         *  top-level fields go. */
        consolidate: ({ data, utils }) => {
            const used = utils.json.pluck(data.output, "$.credits_used");
            return {
                credits: {},
                output: utils.json.pluck(used.rest, "$.credits_remaining")
                    .rest,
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
