import { z } from "zod";

export const zBody = z.strictObject({
    "cn_keyword": z.string().min(1).max(80).describe(
        'Chinese product or trend keyword (e.g. "磁吸支架" or "便携咖啡机") for Xiaohongshu, Douyin Mall and 1688 search.',
    ),
    "en_keyword": z.string().min(2).max(120).describe(
        'English global retail equivalent keyword (e.g. "magnetic phone stand") for Amazon, Walmart and Google Shopping.',
    ),
    "fx_cny_per_usd": z.number().min(4).max(12).describe(
        "Optional CNY per USD exchange rate override; defaults to live ECB/Frankfurter daily reference rate (fallback 7.2).",
    ).optional(),
    "amazon_domain": z.string().min(4).max(40).optional().describe(
        'Target Amazon marketplace domain (default "amazon.com").',
    ),
});
