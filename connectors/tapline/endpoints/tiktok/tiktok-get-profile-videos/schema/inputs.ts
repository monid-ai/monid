import { z } from "zod";

/** `GET /v1/tiktok/profile/videos` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zTiktokGetProfileVideosQueryParams = z.object({
    sort_by: z.enum(["latest", "popular"]).describe(
        "`latest` (default) or `popular`, most viewed first.",
    ).optional(),
    max_cursor: z.string().regex(new RegExp("^[0-9]{1,20}$")).describe(
        "The `max_cursor` from the previous page. Omit it for the first page.",
    ).optional(),
    region: z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Two-letter country code for the proxy, such as `US`, `GB` or `PH`. TikTok answers as it does to a viewer in that country; it does not filter results to that country.",
    ).optional(),
    handle: z.string().regex(new RegExp("^@?[A-Za-z0-9_.]{1,30}$")).describe(
        "TikTok handle, with or without a leading @. One of `handle` or `user_id` is required.",
    ).optional(),
    user_id: z.string().regex(new RegExp("^[0-9]{1,20}$")).describe(
        "Numeric TikTok user id (`user.id`), such as `6659752019493208069`. One of `handle` or `user_id` is required.",
    ).optional(),
    sec_uid: z.string().regex(new RegExp("^MS4wLjAB[A-Za-z0-9_-]{1,120}$"))
        .describe(
            "The TikTok secUid (`user.sec_uid` from `/v1/tiktok/profile`), such as `MS4wLjABAAAAINC_ElRR-l1RCcnEjOZhNO-9wOzAMf-YHXqRY8vvG9bEhMRa6iu23TaE3JPZYXBD`, instead of `handle` or `user_id`; it skips the profile lookup, so a private account answers an empty page instead of a 403.",
        ).optional(),
    include_exact_stats: z.boolean().describe(
        "Set to `true` to read each video's exact counts from TikTok's app: `statistics` then holds unrounded play, like, comment, share and save counts (the web rounds counts above 10,000) plus `download_count`, and the video gains `region` and its tagged place's `location.latitude`/`longitude`. One more upstream read per 20 videos.",
    ).optional(),
}).strict();
