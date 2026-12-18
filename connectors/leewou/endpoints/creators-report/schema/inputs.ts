import { z } from "zod";
import { zCreatorRef, zPlatform } from "../../../schema/common.ts";

/** Leewou `POST /v1/creators/report` body (OpenAPI `ReportRequest`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zReportBody = z.strictObject({
    platform: zPlatform,
    username: zCreatorRef.describe(
        "Handle (leomessi or @leomessi) or profile link (https://www.instagram.com/leomessi). YouTube also takes a channel id (UC…). A link to one of the creator's posts, reels or videos (or a TikTok share link) works too: it stands for the creator who posted it.",
    ),
    sections: z.array(
        z.enum([
            "stats",
            "benchmark",
            "growth",
            "pricing",
            "content",
            "posts",
            "audience",
            "engagers",
            "similar",
            "contacts",
        ]),
    ).min(1).describe(
        "Return only these sections (profile fields always come back). Default: all. stats: stats and content_mix; benchmark: engagement_benchmark; growth: growth; pricing: pricing; content: interests, brand_affinity, hashtags, mentions, topics; posts: posts; similar: similar_creators; contacts: contacts; audience: audience; engagers: engagers.",
    ).optional(),
    format: z.enum(["full", "summary"]).describe(
        'full: the complete report. summary: a compact digest for AI agents (a few thousand tokens) in its own, looser shape: plain-language keys (overview, audience, engagers, content, posts, growth, pricing), percentages as numbers from 0 to 100, lists cut to the top entries, and a `format: "summary"` field. `sections` doesn\'t apply to it. Build integrations on full. Default: full.',
    ).optional(),
});
