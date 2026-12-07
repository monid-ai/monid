import { z } from "zod";

/**
 * `GET /v3/models/audio/voices` (listModelAudioVoices), the two paging
 * parameters.
 *
 * `type` is not mirrored: the endpoint always sends `public`. HeyGen's
 * default, `private`, lists the voices of the workspace behind the key,
 * which are every caller's clones. The public-list filters (`language`,
 * `locale`, `gender`, `age`, `tags`, `query`) were not offered by v1 and
 * are their own increment.
 */
export const zVoicesQuery = z.strictObject({
    limit: z.number().int().min(1).max(100)
        .describe(
            "Voices per page, 1-100 (default 10). A page holds at most 50 " +
                "voices.",
        )
        .optional(),
    token: z.string().min(1)
        .describe("next_token from the previous page.")
        .optional(),
});
