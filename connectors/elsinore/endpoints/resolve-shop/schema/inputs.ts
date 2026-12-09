import { z } from "zod";

/** GET /v1/resolve query params. */
export const zResolveQueryParams = z.object({
    url: z.string().min(1).max(500).describe(
        "What to resolve: a TikTok Shop store URL, a product (PDP) URL, a " +
            "short share link (tiktok.com/t/..., vt.tiktok.com/...), a " +
            "TikTok @handle, or a tracked store's name. Example: " +
            "https://shop.tiktok.com/us/store/shop/7495173442985953451.",
    ),
}).strict();
