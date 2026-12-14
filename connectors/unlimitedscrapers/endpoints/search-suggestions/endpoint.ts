import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokSuggestion } from "../../schema/outputs.ts";
import { zSearchSuggestionsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/suggestions (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Search Suggestions",
        summary:
            "$0.0005/call: TikTok search autocomplete suggestions for a keyword, " +
            "about 10.",
        description:
            "$0.0005 per call. Returns TikTok's search autocomplete suggestions for a " +
            "query, about 10. Each item is TikTok's suggestion object, every field: " +
            "content (the suggested text), word_record (position, language), " +
            "extra_info (predicted click-through score, recall reasons) and the rest; " +
            "fields=clean gives {text, position, language, score}. Input: query. Use " +
            "it to expand a seed keyword into what TikTok users actually search, then " +
            "run unlimitedscrapers#tiktok/search/videos on the results.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "One page only: has_more is always false.",
        ],
    },
    request: { method: "GET", path: "/tiktok/search/suggestions" },
    input: { schema: { queryParams: zSearchSuggestionsQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokSuggestion) },
});
