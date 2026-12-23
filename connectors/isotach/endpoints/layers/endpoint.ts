import { defineEndpoint, UsageModelKind } from "@shared/core";

export default defineEndpoint({
    meta: {
        displayName: "List Site Layers",
        summary:
            "List all 1,049 lookup layers, groups, and the default profile.",
        description:
            "Return the complete catalog of all 1,049 layers available on `isotach#v1/lookup`, including layer names, units, descriptions, groups, and the default site-screening profile. Free ($0) and takes no parameters \u2014 call this first when you need exact layer slugs.",
        docsUrl: "https://docs.isotach.ai/catalog/layers",
        categories: ["geospatial", "infrastructure"],
    },
    request: { method: "GET", path: "/v1/layers" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
