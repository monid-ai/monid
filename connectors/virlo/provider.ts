import { defineProvider, presets } from "@shared/core";

/**
 * Virlo (virlo.ai) — short-form video intelligence for TikTok, YouTube
 * Shorts and Instagram Reels: a searchable library of analyzed videos,
 * Topic Trends (what people talk about, by region), Content Trends (video
 * formats creators are copying), a corpus of about 1.4 million opening
 * hooks, trending sounds, the most-viewed videos of the last 48 hours, and
 * per-hashtag numbers. Seven synchronous calls on ONE host with ONE
 * `Authorization: Bearer virlo_tkn_...` key.
 *
 * BILLING: Virlo meters one pool of credits at $0.01 each
 * (https://dev.virlo.ai/docs/credits, read 2026-12-04). Every successful
 * response states its own charge in the `X-Credits-Used` header (and in
 * dollars in `X-Cost`); error responses are free. Response bodies carry no
 * meter, so there is no `consolidate`: the derived fold is the bill, and
 * `provider.test.ts` holds the seven draws as literals. Library search
 * bills per page that holds results (an empty page is free), so that
 * endpoint owns its estimate and evidence; the other six are flat.
 *
 * OUTPUT: passed through as the vendor sends it. Every 2xx body is
 * `{ "data": ... }`.
 *
 * Left out on purpose: everything that reads or writes per-account state
 * on the one shared vendor key (research agents, tracking, webhooks, the
 * `my_research` / `agent` search scopes, account and top-up routes).
 */
export default defineProvider({
    name: "virlo",
    meta: {
        displayName: "Virlo",
        summary: "Short-form video trends, viral videos, hooks and sounds " +
            "across TikTok, YouTube Shorts and Instagram Reels.",
        description: "Short-form video intelligence across TikTok, YouTube " +
            "Shorts and Instagram Reels. Search a library of analyzed videos " +
            "by topic, look (faceless, talking head, UGC), platform, dates, " +
            "creator size, region and language, ranked by Virality Score " +
            "(how far a video outperformed its creator's following) rather " +
            "than raw views. Read today's Topic Trends by region and " +
            "category, Content Trends (formats creators are copying, " +
            "reviewed by Virlo), a corpus of about 1.4 million opening " +
            "hooks, trending sounds, the most-viewed videos of the last 48 " +
            "hours, and one hashtag's video count and views. Read-only: " +
            "Virlo never posts to or connects to anyone's social accounts.",
        homepageUrl: "https://virlo.ai",
        docsUrl: "https://dev.virlo.ai/docs",
        categories: ["tiktok", "youtube", "instagram", "video-search"],
        notes: [
            "Rank videos by Virality Score (`sort: most_viral`), not raw " +
            "views, and never compare raw views across platforms.",
            "HTTP 429 from the vendor is returned as provider data and not " +
            "charged. Wait for the `Retry-After` seconds, then retry.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.virlo.ai" },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    usage: {
        /** THE credit system: Virlo meters one pool of credits ($0.01). */
        credits: { default: { label: "Virlo credits" } },
    },
});
