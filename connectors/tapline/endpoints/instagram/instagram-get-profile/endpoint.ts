import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramGetProfileQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Instagram Get Profile",
        summary:
            "Get an Instagram profile: bio, followers, following and recent posts.",
        description:
            "Get an Instagram profile by username: bio, follower and following counts, its 12 newest posts and reels, and story highlights.",
        notes: [
            "Media holds one image and one video URL per item; set `media=full` for every size.",
        ],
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
