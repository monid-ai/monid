import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTwitterGetProfileQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "X Get Profile",
        summary: "Get an X (Twitter) profile: bio, followers and following.",
        description:
            "Get an X (Twitter) user profile by username or ID: bio, follower and following counts, location, verification and pinned post.",
        notes: ["Profile data may be cached for up to two minutes."],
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
