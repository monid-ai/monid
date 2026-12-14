import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zReadQuery } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Read X replies",
        summary: "Get replies to a public post by its numeric ID.",
        description:
            "Use the post ID as a string. Returns up to limit replies without requiring the author's handle.",
    },
    request: { method: "GET", path: "/posts/{id}/replies" },
    input: {
        schema: {
            pathParams: z.strictObject({
                id: z.string().regex(/^[0-9]{1,25}$/),
            }),
            queryParams: zReadQuery,
        },
    },
});
