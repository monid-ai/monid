import { z } from "zod";

export const body = z.strictObject({
    "creator_name": z.string().min(2).max(100).describe(
        'Podcast host, newsletter author or long-form YouTube creator name (e.g. "Lenny Rachitsky", "Lex Fridman").',
    ),
    "handle": z.string().min(2).max(60).describe(
        'Primary social handle (without @) for creator audience profile lookup (e.g. "lennysan", "lexfridman").',
    ),
    "platform": z.enum(["youtube", "tiktok", "instagram", "twitter"]).optional()
        .describe(
            'Social platform for creator audience profile check (default "youtube").',
        ),
    "newsletter_or_site_domain": z.string().regex(
        new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"),
    ).describe(
        'Optional newsletter or podcast website root domain (e.g. "lennysnewsletter.com") for SimilarWeb readership volume.',
    ).optional(),
    "sample_youtube_url": z.string().url().describe(
        "Optional long-form YouTube episode URL to measure real ad-read density inside the transcript.",
    ).optional(),
    "sponsor_category": z.string().min(2).max(60).describe(
        'Optional advertiser category (e.g. "B2B SaaS", "fintech") to check historical sponsor overlap.',
    ).optional(),
});
