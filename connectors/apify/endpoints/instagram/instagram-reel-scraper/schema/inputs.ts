import { z } from "zod";

/**
 * apify/instagram-reel-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/apify~instagram-reel-scraper/builds/default →
 * actorDefinition.input) on 2026-12-08 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zInstagramReelScraperBody = z.object({
    username: z.array(z.any()).describe(
        "Add Instagram usernames, profile URLs, IDs, or direct reel URLs. Each item will be processed individually.",
    ),
    resultsLimit: z.number().int().min(1).describe(
        "Set how many reels should be scraped per profile or URL. For example, if set to 5, the scraper will extract up to 5 reels from each profile. This setting is ignored when scraping direct reel URLs.",
    ).optional(),
    onlyPostsNewerThan: z.string().describe(
        "Scrape reels from the provided date up to the present. For audio URLs this filter is ignored. Supported formats include `YYYY-MM-DD`, full ISO timestamps (e.g. `2025-09-23T10:02:01`), or relative time such as `1 day`, `2 weeks`, or `3 months`. All times are evaluated in UTC.",
    ).optional(),
    skipPinnedPosts: z.boolean().describe(
        "Enable this option if you want to exclude pinned reels from the overall results.",
    ).optional(),
    skipTrialReels: z.boolean().describe(
        "If enabled, the feed will be scraped without trial reels: an Instagram feature creators use to test a video with non-followers before sharing it with their existing audience. Learn more.",
    ).optional(),
    includeSharesCount: z.boolean().describe(
        "Extract the number of shares for each reel. Available for paying users only. Upgrade to the Starter plan to unlock it.",
    ).optional(),
    includeTranscript: z.boolean().describe(
        "Extract a text transcript of the reel audio for content analysis. This add-on feature is charged per minute of audio.",
    ).optional(),
    includeDownloadedVideo: z.boolean().describe(
        "Download the reel video and store a local copy before Instagram links expire. This add-on feature is charged per 1 MB downloaded.",
    ).optional(),
});
