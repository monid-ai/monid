import { z } from "zod";

export const zBody = z.strictObject({
    "hashtag": z.string().min(2).max(80).regex(
        new RegExp("^#?[^\\s#/&?=]+$", "u"),
    ).describe(
        'TikTok product or viral trend hashtag with or without leading # (e.g. "tiktokmademebuyit" or "ledfacemask").',
    ),
    "product_keyword": z.string().min(2).max(80).describe(
        'Matching Google Trends consumer search keyword to measure off-platform spillover (e.g. "led face mask").',
    ),
    "country": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).optional()
        .describe(
            'Two-letter ISO market code for TikTok trending boards and Google Trends (default "US").',
        ),
    "time_window": z.enum(["7d", "30d", "90d"]).optional().describe(
        'TikTok trending hashtag ranking window: 7d, 30d or 90d (default "30d").',
    ),
    "creator_handle": z.string().min(2).max(60).describe(
        "Optional lead TikTok Shop creator handle (without @) pushing the trend.",
    ).optional(),
    "creator_user_id": z.string().regex(new RegExp("^\\d{3,25}$", "u"))
        .describe(
            "Optional numeric TikTok creator user_id to pull historical follower milestones.",
        ).optional(),
});
