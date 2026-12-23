import { z } from "zod";

export const zBody = z.strictObject({
    "cn_keyword": z.string().min(1).max(120).describe(
        'Chinese Douyin live-commerce and 1688 search phrase (e.g. "磁吸充电宝" or "筋膜枪").',
    ),
    "en_keyword": z.string().min(2).max(80).describe(
        'English overseas demand keyword for Google Trends velocity check (e.g. "magnetic power bank").',
    ),
    "target_us_retail_usd": z.number().min(2).max(500).optional().describe(
        "Caller target in USD, used only for comparison with independently observed retail prices (default 29.99).",
    ),
    "target_country": z.string().regex(new RegExp("^[a-z]{2}$", "u")).optional()
        .describe(
            'Two-letter lowercase ISO country code for Google Trends demand probe (default "us").',
        ),
    "tiktok_creator_handle": z.string().min(2).max(60).describe(
        "Optional TikTok Shop creator handle (without @) to benchmark live affiliate conversion capacity.",
    ).optional(),
});
