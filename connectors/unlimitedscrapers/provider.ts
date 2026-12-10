import { defineProvider, presets } from "@shared/core";

/**
 * THE one place the API origin lives. Monid calls a Monid-dedicated
 * deployment with the same paths and envelope as the public
 * `https://api.unlimitedscrapers.com/v1`; swap this value to repoint every
 * endpoint (fixtures bind `{{request.url}}`, so tests need no edit).
 */
const BASE_URL = "https://worker.unlimitedscrapers.com/v1";

/**
 * UnlimitedScrapers (unlimitedscrapers.com) — public TikTok data as JSON:
 * profiles, posts, followers, following, videos, comments and replies,
 * music, hashtags, search and the For You feed. Sixteen synchronous GETs,
 * key in `x-api-key`. Vendor docs: https://unlimitedscrapers.com/docs and
 * the machine-readable https://unlimitedscrapers.com/llms.txt.
 *
 * ENVELOPE. Every success answers `{ok, data, cursor, has_more,
 * credits_used, credits_remaining, request_id, endpoint, target, meta}` —
 * `data` is an item list, or one object on profile / video / music /
 * hashtag (then cursor null, has_more false). The connector keeps the
 * envelope (the caller needs `cursor` and `has_more` to page) and strips
 * the two billing fields.
 *
 * BILLING (design D26/D27). One pool: UnlimitedScrapers credits at
 * $0.0001 each ($0.10 per 1,000) — the Monid card, priced per endpoint:
 * 9 credits (music, video search, search suggestions, hashtag search,
 * hashtag), 7 (feed), 5 (followers, following, video, comment replies,
 * music videos, hashtag videos), 4 (posts, comments, user search), 2
 * (profile). Errors and empty results (nothing found / an empty list) cost
 * 0. SOURCE: the vendor's Monid-only rate card, set 2026-12-09 and
 * submitted with this connector (PR #308). It has no public pricing page
 * (unlimitedscrapers.com prices its own plans differently); the card is
 * what the Monid deployment's `credits_used` reports, verified live on
 * 2026-12-09 for profile, posts, comments, music videos and user search.
 * The Monid deployment reports exactly that on `credits_used`, and the
 * meter is AUTHORITATIVE, 0 included:
 *   - `consolidate` claims `credits_used` as-is;
 *   - a 0 claim prunes to an empty claim, which falls back to the derived
 *     fold, so every endpoint is leaf PER_UNIT (RESULT) and the provider
 *     `evidence` counts the call 1 when the meter is positive and 0 when it
 *     reads 0 — the fold is then 0 too (the Vaquill "empty = 0" posture);
 *   - only a MISSING meter falls back to the endpoint's fixed amount
 *     (evidence counts 1, the fold bills the card).
 *
 * ERRORS. `{ok: false, error: {code, message, retryable}}`; 503s
 * (`upstream_failed`, `timeout`, `auth_unavailable`, `lease_unavailable`)
 * are retryable. Final answers, not retryable (deployment of 2026-12-11):
 * 403 `following_hidden` / `followers_hidden` (the user hides that list),
 * 404 `not_found` for music when no video uses exactly the requested
 * music_id, and for hashtag / hashtag videos when no hashtag has exactly
 * that name (no fallback to a similar one). Non-2xx is zero-billed by
 * the engine.
 */
export default defineProvider({
    name: "unlimitedscrapers",
    meta: {
        displayName: "UnlimitedScrapers",
        summary: "Public TikTok data as JSON — profiles, posts, followers, " +
            "videos, comments, music, hashtags, search — from $0.0002 per " +
            "call; empty results free.",
        description: "UnlimitedScrapers is a TikTok scraper API: $0.0002 " +
            "to $0.0009 per call depending on the endpoint, and empty " +
            "results and errors cost nothing. Sixteen GET " +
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
            "Priced per endpoint in credits of $0.0001: 2-9 credits " +
            "($0.0002-$0.0009) per call that returns data. Empty results " +
            "(nothing found, data: []) and errors cost 0. The response's " +
            "own credits_used settles the bill.",
            "List endpoints paginate: while has_more is true and cursor " +
            "is not null, call again with cursor set to the returned " +
            "value, unchanged. Fetch only the pages the task needs; each " +
            "page is a billed call.",
            "Ids (user, video, comment, music, hashtag) are strings of " +
            "digits; missing item fields are null.",
            "A 503 (upstream_failed, timeout, auth_unavailable, " +
            "lease_unavailable) is retryable and not charged.",
            "403 following_hidden / followers_hidden (the user hides " +
            "that list) and 404 not_found are final answers: not " +
            "retryable and not charged.",
            "Typical latency is 1.5-4.5 s per call (measured on every " +
            "endpoint, username and URL lookups included); video, music " +
            "and feed are the slowest at about 4 s.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: BASE_URL },
    // The vendor's shared deadline for all upstream attempts is 25 s, plus
    // up to 15 s resolving a username or short link before it starts.
    timeouts: { requestMs: 45_000, runMs: 45_000 },
    usage: {
        /** THE credit system (design D26): ONE pool of UnlimitedScrapers
         *  credits, $0.0001 each on the Monid card; each endpoint pins its
         *  own per-call draw (2-9). */
        credits: {
            default: {
                label: "UnlimitedScrapers credits",
                description: "$0.0001 each ($0.10 per 1,000); 2-9 per " +
                    "call that returns data depending on the endpoint, 0 " +
                    "for empty results and errors",
            },
        },
        /** A pre-run promise cannot know whether TikTok has a match: every
         *  endpoint is promised at one billed call (its card amount). */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** The settle-side quantity, read off the vendor's meter on the RAW
         *  envelope: 1 billed call when `credits_used` is positive, 0 when
         *  it reads 0 (an empty result), and 1 — the card — only when the
         *  meter is missing. This is what makes a 0 meter settle 0: the
         *  engine prunes a zero claim and falls back to this fold. */
        evidence: ({ data, utils }) => {
            const used = utils.json.optionalGet(data.output, "$.credits_used");
            return {
                counts: {
                    RESULT: typeof used === "number" ? (used > 0 ? 1 : 0) : 1,
                },
            };
        },
        /** The vendor's OWN claim (design D27), authoritative: pluck
         *  `credits_used` (read + strip, one motion) and claim it as-is. A
         *  0 claim prunes to nothing and the evidence above settles 0; an
         *  absent meter claims nothing and the card settles.
         *  `credits_remaining` is the operator account's balance, not the
         *  caller's business: stripped too. */
        consolidate: ({ data, utils }) => {
            const used = utils.json.pluck(data.output, "$.credits_used");
            const remaining = utils.json.pluck(
                used.rest,
                "$.credits_remaining",
            );
            return {
                credits: {
                    ...(typeof used.value === "number"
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
