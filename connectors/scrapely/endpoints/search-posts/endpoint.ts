import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchPostsBody } from "./schema/inputs.ts";

/**
 * `POST /search/posts` — X's own search box over the API, one page per call.
 *
 * The vendor also serves `GET /search/posts` with the same inputs in the
 * query string; only the POST is exposed (one def per path, D22).
 *
 * BILLING: $0.00015 per post returned. The request has NO limiting knob —
 * a call returns one page, and the vendor documents a page as "up to about
 * 20 posts" (its search worker requests 20 per page), so the estimate holds
 * that page ceiling. Empty and failed searches are free; ads and
 * thread-context posts are dropped and never charged. `charged_usd` is the
 * vendor's claim (provider consolidate).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrapely Post Search",
        summary: "Search X (Twitter) posts by keyword, Top or Latest, with " +
            "full author profiles.",
        description: "Search X posts the way X's search box does and get " +
            "one page of up to 20 posts per call, each with its text, " +
            "engagement counts (likes, reposts, replies, quotes, views, " +
            "bookmarks), reply/quote linkage, URLs, mentions, hashtags, " +
            "media, and the full author profile (handle, name, bio, " +
            "location, website, follower counts, verified). `query` takes " +
            "X's full search syntax — exact phrases, OR, -exclusions, " +
            "from:/to:, since:/until:, lang:, min_faves:, filter:links, " +
            "-filter:replies — so buying-intent searches like '\"looking " +
            "for an agency\" -filter:replies' work as written. `type` " +
            "picks 'latest' (default) or 'top'. Page on with `cursor` = " +
            "`next_cursor` from the previous result (null at the end). " +
            "Paid per post returned; a search that finds nothing costs " +
            "nothing. Returns posts, not a person directory: to search " +
            "people by bio or location use scrapely#people/search, and to " +
            "list an account's audience use scrapely#lists.",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter"],
        notes: [
            "Usually answers in 2-4 seconds; a 503 means the search pool is " +
            "busy (retry after a minute) and a 502/504 is a failed or " +
            "timed-out search — all free.",
            "X rejects some operator combinations; that surfaces as a 400 " +
            "with X's reason in `error`.",
        ],
    },
    request: { method: "POST", path: "/search/posts" },
    input: { schema: { body: zSearchPostsBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "posts returned",
            description: "posts on the returned page; ads and " +
                "thread-context posts are never counted",
            consumes: { credit: "default", amount: 0.00015 },
        },
        /** One page per call, and a page is at most 20 posts — the
         *  request carries no knob to promise fewer. */
        estimate: () => ({ counts: { RESULT: 20 } }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.posts") },
        }),
    },
});
