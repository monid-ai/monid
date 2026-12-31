import { defineEndpoint, UsageModelKind } from "@shared/core";

export default defineEndpoint({
    meta: {
        displayName: "List Images",
        summary: "List what a box can start from.",
        description:
            "List the images a box can start from, with the main tools and " +
            "versions in each. Use an image's name as `image` in Create Box. " +
            "Without one, a box starts from `base`: Ubuntu with Node.js, " +
            "Python and git.",
        docsUrl: "https://docs.kookabox.dev/good-to-know/image-marketplace",
    },
    endpoint: "/list-images",
    request: { method: "GET", path: "/v1/images" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
