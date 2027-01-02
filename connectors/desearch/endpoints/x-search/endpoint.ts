import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zXSearchQueryParams } from "./schema/inputs.ts";

/**
 * Desearch `GET /twitter` — keyword search over live X posts.
 *
 * Rate card (https://api.desearch.ai/pricing.json, "X Search", read
 * 2026-12-08): $0.15 per 1,000 posts = $0.00015 per post, billed per
 * unique post id returned with a 10-post minimum per successful search —
 * an empty 200 is charged that minimum too. A 422, a 503 and a blocked
 * query are not charged. One page holds up to 20 posts, so the estimate
 * reserves 20.
 *
 * The body is a bare JSON ARRAY, so the vendor's cost claim lives only in
 * the `X-Desearch-Cost-Usd` header: there is no consolidate claim and the
 * derived fold (max(unique posts, 10) x $0.00015) is the bill — the same
 * rule the vendor applies.
 *
 * Paging: the next-page cursor arrives in the `x-desearch-next-cursor`
 * response header. A synchronous endpoint cannot return it, so this
 * endpoint returns the first page only; narrow with dates, `user` or
 * engagement filters instead.
 */
export default defineEndpoint({
    meta: {
        displayName: "Desearch X Search",
        summary: "Search live X (Twitter) posts by keyword with X " +
            "operators and engagement filters.",
        description: "Search live X (Twitter) posts. Returns one page of " +
            "up to 20 posts, each with full text, author profile " +
            "(followers, verification), engagement counts (likes, " +
            "reposts, replies, quotes, views, bookmarks), media, " +
            "entities and the post URL. Supports X operators in `query` " +
            '(from:, to:, #hashtag, "exact phrase", -exclude, OR) plus ' +
            "`sort` (Top or Latest), a date window (`start_date`, " +
            "`end_date`), `lang`, verification filters and minimum " +
            "likes, reposts or replies. Posts that contain none of the " +
            "query's words are left out, so a page can hold fewer than " +
            "20. First page only: narrow the query or the date window to " +
            "reach older posts. For one known post use `desearch#twitter/post`.",
        docsUrl: "https://www.desearch.ai/docs/api-reference/get-twitter",
        categories: ["twitter"],
        notes: [
            "$0.00015 per unique post returned, with a 10-post minimum " +
            "per successful search (an empty result is charged the " +
            "minimum). Failed searches are not charged.",
        ],
    },
    request: { method: "GET", path: "/twitter" },
    input: { schema: { queryParams: zXSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            // $0.15 / 1,000 posts (pricing.json "X Search")
            consumes: { credit: "default", amount: 0.00015 },
            unit: Unit.RESULT,
            label: "posts",
            description: "unique posts returned, minimum 10 per search",
        },
        /** One page reserves 20 posts (the vendor's own hold). */
        estimate: () => ({ counts: { RESULT: 20 } }),
        /** Unique post ids, floored at the vendor's 10-post minimum. */
        evidence: ({ data }) => {
            const posts = Array.isArray(data.output) ? data.output : [];
            const ids = posts.map((p) =>
                p !== null && typeof p === "object" && !Array.isArray(p) &&
                    typeof p.id === "string"
                    ? p.id
                    : ""
            ).filter((id) => id !== "");
            const unique = ids.filter((id, i) => ids.indexOf(id) === i);
            return { counts: { RESULT: Math.max(unique.length, 10) } };
        },
    },
});
