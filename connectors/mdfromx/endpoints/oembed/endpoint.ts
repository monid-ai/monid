import { defineEndpoint } from "@shared/core";
import { zOembedQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Build an X oEmbed card",
        summary: "Build oEmbed metadata for a post link.",
        description:
            "Builds a link or rich card from the supplied fields without fetching the post. A post URL takes precedence over author and status.",
    },
    request: { method: "GET", path: "/oembed" },
    input: {
        schema: {
            queryParams: zOembedQuery,
        },
    },
});
