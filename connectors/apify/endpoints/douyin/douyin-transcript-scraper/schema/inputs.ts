import { z } from "zod";

/**
 * ethereal_wool/douyin-transcript-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/ethereal_wool~douyin-transcript-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zDouyinTranscriptScraperBody = z.object({
    videoUrls: z.array(z.string()).describe(
        "Douyin video links to transcribe. Accepts full URLs (`https://www.douyin.com/video/123...`), short share links (`https://v.douyin.com/XXXX/`), pasted share text containing such a link, or bare video IDs. One transcript is produced per video.",
    ),
    language: z.enum(["zh", "yue", "auto", "en", "ja", "ko"]).describe(
        "Language spoken in the videos. Defaults to Chinese (抖音 is Mandarin-heavy and Chinese accuracy is best-in-class). Choose Cantonese for 粤语 content, or Auto for mixed / non-Chinese audio.",
    ).optional(),
    outputSrt: z.boolean().describe(
        "Export timed sentences from the completed transcript. An empty or untimed result produces no subtitle files.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. Route the upstream API calls through an Apify Proxy to vary the source IP. Usually not needed.",
    ).optional(),
});
