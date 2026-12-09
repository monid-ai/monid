import { z } from "zod";

/** `GET /reddit/user/posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zRedditUserPostsQueryParams = z.object({
    username: z.string().regex(new RegExp("^[A-Za-z0-9_-]{3,20}$")),
    sort: z.enum(["hot", "new", "top", "controversial"]).optional(),
    t: z.enum(["hour", "day", "week", "month", "year", "all"]).optional(),
    after: z.string().regex(new RegExp("^t[1-6]_[a-z0-9]{1,12}$")).optional(),
    limit: z.number().int().min(1).max(100).optional(),
}).strict();
