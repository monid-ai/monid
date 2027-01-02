import { z } from "zod";

/** `GET /linkedin/company/posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zLinkedinCompanyPostsQueryParams = z.object({
    slug: z.string().regex(new RegExp("^[a-z0-9-]+$")).describe(
        "LinkedIn company slug, e.g. tesla-motors. Use the slug, not the brand name: /company/tesla/ does not exist while /company/tesla-motors/ does.",
    ),
}).strict();
