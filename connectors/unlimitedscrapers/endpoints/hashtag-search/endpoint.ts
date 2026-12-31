import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListOutput, zTikTokHashtag } from "../../schema/outputs.ts";
import { zHashtagSearchQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/hashtag/search (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag Search",
        summary: "TikTok hashtags matching a keyword with every field TikTok " +
            "returns, including ids and view counts.",
        description: "Returns TikTok hashtags matching a query, up to 30 per " +
            "page. Each item is TikTok's full hashtag (challenge) object: id and cid " +
            "(the ch_id other hashtag endpoints take), url, cha_name, desc, " +
            "view_count, user_count, use_count and the rest; the rest of TikTok's " +
            "search card is under search_card. Input: query (a leading # is ignored); " +
            "optional count (1-30, default 30), cursor, fields=clean for a compact " +
            "shape. For one hashtag by name use unlimitedscrapers#tiktok/hashtag.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "TikTok answers with fuzzy matches, so even an unusual keyword usually " +
            "returns hashtags.",
            "TikTok ends the list at about 300 results (fewer for narrow queries). " +
            "Later pages can repeat a few hashtags; de-duplicate by id.",
        ],
    },
    endpoint: "/tiktok/hashtags",
    request: { method: "GET", path: "/tiktok/hashtag/search" },
    input: { schema: { queryParams: zHashtagSearchQueryParams } },
    /** The vendor's rate for this endpoint; the rest settle the provider's. */
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.000725 },
        },
    },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokHashtag) },
});
