import { z } from "zod";

/**
 * khadinakbar/instagram-highlights-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~instagram-highlights-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zInstagramHighlightsScraperBody = z.object({
    usernames: z.array(z.string()).describe(
        'Public Instagram profiles whose highlights you want. Accepts a handle ("instagram"), an @handle ("@natgeo") or a profile URL ("https://www.instagram.com/instagram/"). Leave empty when you only pass highlight IDs. Not for post, reel or hashtag URLs.',
    ).optional(),
    highlightIds: z.array(z.string()).describe(
        'Highlight IDs ("18142207969557132") or highlight URLs ("https://www.instagram.com/stories/highlights/18142207969557132/") to read directly, without listing a profile first. Use alone or together with usernames. Not for story, post or profile URLs.',
    ).optional(),
    includeActiveStories: z.boolean().describe(
        'Also check each username for stories posted in the last 24 hours and save one row per live story (recordType "active_story") with media URLs, posted and expiry time and link stickers. Each saved story costs the same as a story item. Profiles with no live stories, or private profiles, give no rows...',
    ).optional(),
    includeStatusRows: z.boolean().describe(
        'When true, the dataset also gets one free row per username or highlight (recordType "target_status") saying what happened: ok, not_found, private, no_highlights, no_active_stories, failed or not_processed, with counts. These rows are never charged and are not counted in maxTotalItems. Off by defa...',
    ).optional(),
    includeHighlights: z.boolean().describe(
        'On (default): the saved highlights of each username are scraped. Switch off, with "Include live 24-hour stories" on, to get live stories only. Highlight IDs you pass directly are always scraped.',
    ).optional(),
    includeStories: z.boolean().describe(
        "On (default): one row per story item with photo or video link, time posted, link sticker and video length. Off: one row per highlight only (title, cover, owner) at a lower price per row. Off is a cheap way to list highlights before you choose which ones to open.",
    ).optional(),
    maxHighlightsPerUser: z.number().int().min(1).max(200).describe(
        'Most highlights read per username, newest first. Accepts 1-200; default 20. More highlights means more rows and a higher possible cost. This does not limit story items: use "Max story items per highlight" for that.',
    ).optional(),
    maxStoriesPerHighlight: z.number().int().min(1).max(1000).describe(
        'Most story items saved per highlight. Accepts 1-1000; default 100. Most highlights hold 5 to 50 stories. This is not the limit for the whole run: use "Max total rows per run" for that.',
    ).optional(),
    maxActiveStoriesPerUser: z.number().int().min(1).max(200).describe(
        "Most live 24-hour stories saved per username when live stories are on. Accepts 1-200; default 100.",
    ).optional(),
    maxTotalItems: z.number().int().min(1).max(100000).describe(
        "The most rows one run may save across all profiles; the run stops cleanly when it is reached. Accepts 1-100000; default 5000 (the filled-in 100 is a small first test). This is your spend limit: rows times the price per row. Runs from a Free Apify plan return up to 250 rows.",
    ).optional(),
    includeRawData: z.boolean().describe(
        'Adds the unchanged source record to each row under "raw", for debugging. Default: off, because it makes rows about three times larger. Normal runs do not need it: every useful field is already in the row.',
    ).optional(),
    allowCostlyFallback: z.boolean().describe(
        "Only for live 24-hour stories. If the main live-stories route does not answer, that profile is skipped, marked route_unavailable and not charged. Switch this on to try a slower backup route instead. Your price stays the same. Default: off. Highlights do not need it.",
    ).optional(),
});
