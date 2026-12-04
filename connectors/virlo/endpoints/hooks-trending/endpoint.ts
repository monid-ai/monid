import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHooksTrendingQuery } from "./schema/inputs.ts";

/** GET /v1/hooks/trending — the strongest hooks from recent posts. */
export default defineEndpoint({
    meta: {
        displayName: "Trending Short-Form Video Hooks",
        summary: "The strongest opening lines from recent TikTok, Shorts " +
            "and Reels posts, ranked by Virality Score.",
        description: "The strongest verbatim opening hooks posted in the " +
            "last 7, 14 or 30 days across Virlo's corpus of about 1.4 " +
            "million hooks, ranked by Virality Score (how far the video " +
            "outran its creator's audience) or by views. Each hook carries " +
            "the exact opening line, its spoken and visual hook types, the " +
            "source post with its metrics, and how many posts open with the " +
            "same line. Filter by platform, category, hook type, language " +
            "and minimum views. Suited to answering what hooks are working " +
            "right now; to find hooks with a given phrasing use " +
            "virlo#v1/hooks/search.",
        docsUrl: "https://dev.virlo.ai/docs/hooks#trending-hooks",
        notes: [
            "25 credits per call (one page).",
            "Top 1,000 results; `pagination.total` is null, so page with " +
            "`has_next_page`.",
        ],
    },
    request: { method: "GET", path: "/v1/hooks/trending" },
    input: { schema: { queryParams: zHooksTrendingQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 25 },
        },
    },
});
