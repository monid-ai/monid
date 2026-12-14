import { z } from "zod";

export const zPostsQueryParams = z.strictObject({
    url: z.string().regex(
        /^https?:\/\/(?:x|(?:www\.|mobile\.)?twitter)\.com\/[a-zA-Z0-9_]{1,15}\/status\/[0-9]+(?:\/(?:video|photo)\/[1-9][0-9]*)?\/?(?:[?#].*)?$/,
    ).describe("Public post link, e.g. https://x.com/jack/status/20"),
    thread: z.string().regex(/^(off|full|conversation|[2-9]|[1-9][0-9]|100)$/)
        .optional().describe(
            "Use off for one post, 2–100 for a post count, or full or conversation for all available context.",
        ),
});
