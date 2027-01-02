import { z } from "zod";

/** `GET /twitter/post` query params — the OpenAPI mirror (D25). */
export const zXPostQueryParams = z.object({
    id: z.string().regex(/^\d+$/).describe(
        "The numeric id of the post, e.g. the digits after /status/ in " +
            "its URL.",
    ),
}).strict();
