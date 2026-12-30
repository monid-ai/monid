import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * THE one place the API origin lives: the public API's v2, the same host
 * and behaviour every UnlimitedScrapers customer gets. v2 returns every
 * field TikTok sends for each item (v1, its compact cleaned shape, is
 * frozen; v2 is the same 15 endpoints, params, envelope, paging and
 * errors). The key is an ordinary API key of a normal prepaid account
 * (any customer's key behaves the same). Swap this value to repoint every
 * endpoint (fixtures bind `{{request.url}}`, so tests need no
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
 * null, has_more false). A target that is missing, deleted, private or
 * hidden is a success too: `data` null or `[]`, a `message` and a top-level
 * flag (`account_deactivated`, `music_not_found`, `following_hidden`, …).
 * By default (v2 `fields=full`) each item is TikTok's own object, every
 * field kept, plus the vendor's `id`/`url`; TikTok's other top-level fields
 * ride in `meta.tiktok`. `fields=clean` gives the compact v1 shape,
 * `raw=true` TikTok's whole answer. The
 * connector keeps the envelope (the caller needs `cursor` and `has_more`
 * to page) and strips the billing fields (`cost_usd`, `credits_used` and
 * `credits_remaining`).
 *
 * BILLING. A fixed price per completed call, set per endpoint. Every 2xx
 * is billed, also one that finds nothing (an empty page, a missing or
 * hidden target: a free 404 or 403 until 2026-12-26); errors are free (the
 * engine zero-bills every non-2xx). The pool is US dollars and the model is
 * PER_CALL (the keenable posture): $0.000135 here, and the five endpoints
 * with another price declare their own. The bill is the derived fold, never
 * the vendor's meter: `cost_usd` and `credits_used` are what the vendor
 * charged the operator, not what the buyer owes, so they leave the output
 * and the claim stays empty.
 * SOURCE: "USD rates for v1 and v2" in https://unlimitedscrapers.com/docs.md,
 * read 2026-12-30.
 *
 * ERRORS. `{ok: false, error: {code, message, retryable}, request_id}`.
 * Retryable: 503 `upstream_failed` / `timeout` (the vendor already retried
 * on fresh routes; Retry-After). Final, not retryable, all free:
 * 400 `bad_request`; 401 `invalid_api_key`; 402 `insufficient_credits`
 * (the operator's vendor account is out of credits); 403
 * `account_suspended`; 404 `not_found` (no such endpoint path). Until
 * 2026-12-26 a hidden list was a 403 `following_hidden` /
 * `followers_hidden` and a missing target a 404; `fromError` still reads
 * them. Non-2xx is zero-billed by the engine. The caller sees the
 * vendor's words only for codes about the call or its target; the
 * operator-account codes (401, 402, `account_suspended`, any undocumented
 * code) reach it as a neutral `provider_unavailable` (`output.fromError`).
 */
export default defineProvider({
    name: "unlimitedscrapers",
    meta: {
        displayName: "UnlimitedScrapers",
        summary: "Public TikTok data as JSON — profiles, posts, followers, " +
            "videos, comments, music, hashtags, search — with every field " +
            "TikTok returns.",
        description: "UnlimitedScrapers is a TikTok scraper API: a fixed " +
            "price per completed call, set per endpoint; errors free. " +
            "Fifteen GET endpoints return public TikTok data with every field " +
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
            "Every completed lookup is billed, also when it finds " +
            "nothing: an empty page, or a target that does not exist, was " +
            "deleted, is private or hides its list. Such a target answers " +
            "200 with data null or [], a message and a flag such as " +
            "account_deactivated: do not retry it. Errors cost nothing.",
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
            "provider_unavailable means the service is temporarily " +
            "unavailable, not that the request is wrong: retry later. Not " +
            "charged.",
            "Typical latency is 1-4 s per call (username and URL lookups " +
            "included).",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: {
        baseUrl: BASE_URL,
        headers: { Accept: "application/json" },
    },
    // Monid's hosted UnlimitedScrapers adaptor budgets: a request that has
    // not answered in 30 s ends as a free timeout with a run id, inside a
    // 40 s run. Measured latency is 1.4-6.1 s (drills 2026-12-14/16); the
    // vendor's own deadline is 25 s upstream plus up to 15 s resolving a
    // username or short link. v2 bodies are large (a 30-post page is
    // ~2.8 MB, ~570 KB gzipped).
    timeouts: { requestMs: 30_000, runMs: 40_000 },
    usage: {
        /** THE credit system (design D26 / D9): the price is in dollars, so
         *  the pool is USD (exa, keenable). The model below is the vendor's
         *  base rate; an endpoint with another price declares its own. */
        credits: { default: { label: "US dollars" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.000135 },
        },
        /** `cost_usd`, `credits_used` and `credits_remaining` are the
         *  operator's account state with the vendor, so they leave the output
         *  here. The claim stays EMPTY: the operator's cost is not the
         *  listing's price, so the derived fold settles (keenable posture).
         *  `pluck` is exact: only the top-level fields go. */
        consolidate: ({ data, utils }) => {
            const cost = utils.json.pluck(data.output, "$.cost_usd");
            const used = utils.json.pluck(cost.rest, "$.credits_used");
            return {
                credits: {},
                output: utils.json.pluck(used.rest, "$.credits_remaining")
                    .rest,
            };
        },
    },
    output: {
        /** The vendor's error envelope `{ok: false, error: {code, message,
         *  retryable}}` → one digestible shape, never the raw body. One
         *  operator key serves every caller, so only codes about the call or
         *  its TikTok target keep the vendor's words (vendor paths in the
         *  message rewritten to endpoint names, as Monid's hosted adaptor
         *  does). Every other code — 401 `invalid_api_key`, 402
         *  `insufficient_credits`, 403 `account_suspended` /
         *  `endpoint_disabled` / `forbidden`, anything undocumented or a
         *  body without a code — describes the operator's own vendor
         *  account, and becomes the hosted adaptor's neutral
         *  `provider_unavailable` (fail closed). The HTTP status stays the
         *  vendor's: fromError cannot change it. Closed term, so the code
         *  list and the path map are literals here. */
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error.code");
            const callerFacing = [
                "bad_request",
                "not_found",
                "gone",
                "followers_hidden",
                "following_hidden",
                "timeout",
                "upstream_failed",
            ];
            if (typeof code !== "string" || !callerFacing.includes(code)) {
                return {
                    code: "provider_unavailable",
                    message: "Service temporarily unavailable. Retry later.",
                };
            }
            const endpointByVendorPath: Record<string, string> = {
                "/tiktok/user/profile": "/tiktok/profile",
                "/tiktok/user/posts": "/tiktok/profile-videos",
                "/tiktok/user/followers": "/tiktok/followers",
                "/tiktok/user/following": "/tiktok/following",
                "/tiktok/video": "/tiktok/video",
                "/tiktok/video/comments": "/tiktok/comments",
                "/tiktok/video/comment/replies": "/tiktok/comment-replies",
                "/tiktok/music": "/tiktok/song",
                "/tiktok/music/videos": "/tiktok/song-videos",
                "/tiktok/search/videos": "/tiktok/search-keyword",
                "/tiktok/search/users": "/tiktok/search-users",
                "/tiktok/search/suggestions": "/tiktok/search-suggestions",
                "/tiktok/hashtag": "/tiktok/hashtag",
                "/tiktok/hashtag/search": "/tiktok/hashtags",
                "/tiktok/hashtag/videos": "/tiktok/search-hashtag",
            };
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const retryable = utils.json.optionalGet(
                data.output,
                "$.error.retryable",
            );
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                        .replace(
                            /\/v[0-9]+(\/tiktok(?:\/[A-Za-z0-9_-]+)+)/g,
                            (match: string, path: string) =>
                                endpointByVendorPath[path] ?? match,
                        )
                        .replace(/\/v[0-9]+((?:\/[A-Za-z0-9_-]+)+)/g, "$1")
                    : "UnlimitedScrapers error",
                code,
                ...(typeof retryable === "boolean" ? { retryable } : {}),
            };
        },
    },
});
