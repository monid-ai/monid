import { z } from "zod";

export const zBody = z.strictObject({
    "keyword": z.string().min(1).max(120).describe(
        'Chinese brand or product search term across Xiaohongshu notes, store SKUs and Taobao (e.g. "防晒霜" or "珀莱雅早C晚A").',
    ),
    "product_id": z.string().regex(new RegExp("^[a-f0-9]{24}$", "u")).describe(
        "Optional 24-character Xiaohongshu store product ID to audit detail and buyer reviews directly.",
    ).optional(),
    "tmall_only": z.boolean().optional().describe(
        "Set true to restrict Taobao price-band comparison to official Tmall flagship listings (up to 10 results).",
    ),
});
