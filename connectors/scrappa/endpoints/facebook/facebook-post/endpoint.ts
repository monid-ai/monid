import { defineEndpoint } from "@shared/core";
import { zFacebookPostQueryParams } from "./schema/inputs.ts";

/** GET /facebook/post — Facebook Post. */
export default defineEndpoint({
    meta: {
        displayName: "Facebook Post",
        summary:
            "Get one public Facebook post by permalink: text, author, time, reaction counts and attachments.",
        description:
            "Get one public Facebook post by its permalink: post text, creation time, author name, the aggregate reaction count with a breakdown per reaction type where Facebook shows it, and the attachment references. Suited to checking a specific post. Find posts with scrappa#facebook/profile/feed.",
        docsUrl: "https://scrappa.co/docs/facebook-api/facebook_post",
        categories: ["facebook"],
        notes: [
            "`permalink` is the full post URL. The call can take up to about 25 seconds. Counts Facebook hides are null.",
        ],
    },
    request: { method: "GET", path: "/facebook/post" },
    input: {
        schema: {
            queryParams: zFacebookPostQueryParams,
        },
    },
});
