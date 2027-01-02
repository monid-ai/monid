import { z } from "zod";

/**
 * ethereal_wool/bilibili-transcript-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/ethereal_wool~bilibili-transcript-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zBilibiliTranscriptScraperBody = z.object({
    videoUrls: z.array(z.string()).describe(
        "Bilibili video links to transcribe. Accepts full URLs (`https://www.bilibili.com/video/BV…`), short share links (`https://b23.tv/XXXX`), or bare BV ids. One transcript is produced per video (part 1 for multi-part videos).",
    ),
    language: z.enum(["zh", "yue", "auto", "en", "ja", "ko"]).describe(
        "Language spoken in the videos. Defaults to Chinese (B站 is Mandarin-heavy and Chinese accuracy is best-in-class). Choose Cantonese for 粤语 content, or Auto for mixed / non-Chinese audio.",
    ).optional(),
    maxDurationMinutes: z.number().int().min(1).max(240).describe(
        "Videos longer than this are skipped (and not charged). Bilibili hosts multi-hour videos; the default keeps runs fast and predictable. Raise it up to 240 for long lectures or documentaries.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. Route the upstream API calls through an Apify Proxy to vary the source IP. Usually not needed.",
    ).optional(),
});
