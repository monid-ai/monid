import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTwitterGetProfileQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "X Get Profile",
        summary:
            "Returns a profile by `handle` or `user_id`, including its bio, follower counts, profile images, location, verification, and pinned post ID.",
        description:
            "Returns a profile by `handle` or `user_id`, including its bio, follower counts, profile images, location, verification, and pinned post ID. Profile data may be cached for up to two minutes.",
        docsUrl: "https://tapline.sh/docs/twitter",
        categories: ["twitter"],
    },
    endpoint: "/twitter/profile",
    request: { method: "GET", path: "/v1/twitter/profile" },
    input: {
        schema: {
            queryParams: z.union([
                zTwitterGetProfileQueryParams.required({ handle: true }),
                zTwitterGetProfileQueryParams.required({ user_id: true }),
            ]),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
