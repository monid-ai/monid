import { z } from "zod";

export const zTikTokProfileBody = z.strictObject({
    username: z.string().min(1).describe(
        "TikTok handle with or without @ (e.g. 'tiktok'). Supply username or url.",
    ).optional(),
    url: z.string().min(1).describe(
        "TikTok profile URL. Supply username or url.",
    ).optional(),
});
