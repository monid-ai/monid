import { defineEndpoint, UsageModelKind } from "@shared/core";

/** `GET /public/categories` — marketplace category tree. */
export default defineEndpoint({
    meta: {
        displayName: "List Harbor Categories",
        summary: "List Harbor marketplace categories and subcategories.",
        description: "Return the Harbor marketplace category tree. Each node " +
            "has id, slug, human label, `activeListingCount`, and nested " +
            "`children` for subcategories. Free, unauthenticated, and takes " +
            "no parameters — call once to learn valid `category` slugs for " +
            "`harbor#public/listings`.",
        docsUrl: "https://harbormarket.ai/api/v1/public/openapi.json",
        categories: ["marketplace"],
    },
    request: { method: "GET", path: "/public/categories" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
