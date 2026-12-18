import { z } from "zod";

/**
 * studio001/naver-blog-cafe-pro-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/studio001~naver-blog-cafe-pro-scraper/builds/default →
 * actorDefinition.input) on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zNaverBlogCafeProScraperBody = z.object({
    queries: z.array(z.string()).describe(
        'List of Korean Hangul or brand search queries for Naver Blog & Cafe (e.g., ["올리브영 세럼", "성수 카페"]). Automatically NFKC-normalized.',
    ),
    sources: z.array(z.string()).describe(
        'Naver sources to search and extract: "blog", "cafe", or both (["blog", "cafe"]).',
    ).optional(),
    maxPostsPerQuery: z.number().int().min(1).max(200).describe(
        "Maximum unique posts to collect per source for each query (auto-paginates via Naver search cursors up to 200).",
    ).optional(),
    includeFullContent: z.boolean().describe(
        "When true, returns complete article bodyText; when false, returns a 280-character preview while still extracting wordCount, charCount, imageCount, tags, readCount, and commentCount.",
    ).optional(),
    includeComments: z.boolean().describe(
        "Extracts up to 10 top public comments (author, content, publishedAt) from public Naver Cafe articles.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional Apify Proxy configuration. Runs proxy-free by default ({useApifyProxy: false}) for minimal cost; enable only for massive batch crawls.",
    ).optional(),
    maxTotalChargeUsd: z.number().min(0).describe(
        "Optional hard Pay-Per-Event spending limit (USD) for this run. Stops gracefully before exceeding this cap.",
    ).optional(),
});
