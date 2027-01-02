import { z } from "zod";

/** Mirrors `GET /v1/x/users/{username}/tweets` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsXXUserTweetsPathParams = z.object({
    username: z.string().min(1).max(200).describe(
        "Handle, with or without the @, or a profile URL.",
    ),
}).strict();

export const zGsXXUserTweetsQueryParams = z.object({
    since: z.string().min(10).max(40).describe(
        "Only posts on or after this time. Reaching an older post ends the walk: YYYY-MM-DD (UTC) or an ISO 8601 timestamp.",
    ).optional(),
    until: z.string().min(10).max(40).describe(
        "Only posts on or before this time (a date includes that whole UTC day): YYYY-MM-DD (UTC) or an ISO 8601 timestamp.",
    ).optional(),
    stop_at_id: z.string().min(1).max(300).describe(
        "The newest post you already hold (id or URL): the page stops just before it and there is no next page.",
    ).optional(),
}).strict();
