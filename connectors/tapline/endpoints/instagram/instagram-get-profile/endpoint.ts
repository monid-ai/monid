import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramGetProfileQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Instagram Get Profile",
        summary:
            "Returns an account's profile with its 12 newest posts, 12 newest reels and story highlights.",
        description:
            "Returns an account's profile with its 12 newest posts, 12 newest reels and story highlights. Media holds one image and one video URL per item; set `media=full` for every size.",
        docsUrl: "https://tapline.sh/docs/instagram",
        categories: ["instagram"],
    },
    endpoint: "/instagram/profile",
    request: { method: "GET", path: "/v1/instagram/profile" },
    input: { schema: { queryParams: zInstagramGetProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 3 },
        },
    },
});
