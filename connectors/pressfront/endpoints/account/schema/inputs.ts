import { z } from "zod";

/** `GET /v1/accounts/{handle}` path parameters. */
export const zAccountPathParams = z.object({
    handle: z.string().min(1).describe(
        "An X @handle (with or without the @) or a Bluesky handle like " +
            "name.bsky.social.",
    ),
});

/** `GET /v1/accounts/{handle}` query parameters. */
export const zAccountQueryParams = z.object({
    limit: z.number().int().min(1).max(100).optional().describe(
        "How many traces to return, 1 to 100 (default 20).",
    ),
});
