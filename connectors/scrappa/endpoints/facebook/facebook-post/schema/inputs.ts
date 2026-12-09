import { z } from "zod";

/** `GET /facebook/post` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zFacebookPostQueryParams = z.object({
    permalink: z.string().min(1).max(500).describe(
        "Full Facebook permalink for the post",
    ),
}).strict();
