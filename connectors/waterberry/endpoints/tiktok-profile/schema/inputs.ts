import { z } from "zod";

const zBase = z.strictObject({
    username: z.string().min(1).describe(
        "TikTok handle with or without @ (e.g. 'tiktok'). Supply username or url.",
    ).optional(),
    url: z.string().min(1).describe(
        "TikTok profile URL. Supply username or url.",
    ).optional(),
});

export const zTikTokProfileBody = z.union([
    zBase.required({ username: true }),
    zBase.required({ url: true }),
]);
