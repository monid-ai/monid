import { z } from "zod";

/** Mirrors `GET /v1/x/search/tweets` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsXXSearchTweetsQueryParams = z.object({
    q: z.string().min(1).max(500).describe("X search query."),
    product: z.enum(["latest", "top"]).describe(
        "latest (newest first, default) or top.",
    ).optional(),
    since: z.string().min(10).max(40).describe(
        "Only posts on or after this time (sent to X as since_time:): YYYY-MM-DD (UTC) or an ISO 8601 timestamp.",
    ).optional(),
    until: z.string().min(10).max(40).describe(
        "Only posts on or before this time (sent to X as until_time:): YYYY-MM-DD (UTC) or an ISO 8601 timestamp.",
    ).optional(),
    after: z.string().min(1).max(200).regex(/^[A-Za-z0-9_=-]+$/).describe(
        "Cursor: the previous page's `meta.next_token`.",
    ).optional(),
}).strict();
