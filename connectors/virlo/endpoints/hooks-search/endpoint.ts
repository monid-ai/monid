import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHooksSearchQuery } from "./schema/inputs.ts";

/** GET /v1/hooks/search — search about 1.4 million opening hooks. */
export default defineEndpoint({
    meta: {
        displayName: "Search Short-Form Video Hooks",
        summary: "Search about 1.4 million opening hooks from TikTok, Shorts " +
            "and Reels by phrase or hook type.",
        description: "Searches Virlo's corpus of about 1.4 million opening " +
            "hooks (the first spoken or on-screen line of a short-form " +
            "video) from TikTok, YouTube Shorts and Instagram Reels, by " +
            "phrase, spoken hook type or first-frame visual type. Each hook " +
            "comes with its source video, views, Virality Score, platform, " +
            "category and language, and how it matched. Filter by platform, " +
            "content category, language and minimum views. Suited to " +
            "copywriting and script agents looking for hooks proven on real " +
            "videos; for whole videos use virlo#v1/search/videos.",
        docsUrl: "https://dev.virlo.ai/docs/hooks#search-hooks",
        notes: [
            "Send at least one of `q`, `hook_type` or `visual_hook_type`; " +
            "otherwise the vendor answers 400 (not charged).",
            "`q` needs at least one word of 3 or more letters or digits.",
            "25 credits per call (one page).",
        ],
    },
    request: { method: "GET", path: "/v1/hooks/search" },
    input: { schema: { queryParams: zHooksSearchQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 25 },
        },
    },
});
