import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHarborListListingsQuery } from "./schema/inputs.ts";

/** `GET /public/listings` — search active public marketplace listings. */
export default defineEndpoint({
    meta: {
        displayName: "Search Harbor Listings",
        summary:
            "Search active Harbor listings for services, digital goods, and physical products.",
        description: "Search public, active Harbor marketplace listings. " +
            "Filter by text (`q`), category slug, listing type (`digital`, " +
            "`service`, or `physical`), and price bounds in minor units " +
            "(cents). Paginate with `limit` (up to 50) and `offset`. Each " +
            "row includes id, slug, title, summary, type, price, currency, " +
            "seller handle and display name, canonical listing URL, and " +
            "timestamps. Free and needs no API key — use " +
            "`harbor#public/listings/{idOrSlug}` for full description and " +
            "delivery fields, and `harbor#public/categories` for valid " +
            "category slugs.",
        docsUrl: "https://harbormarket.ai/api/v1/public/openapi.json",
        categories: ["marketplace", "jobs"],
    },
    request: { method: "GET", path: "/public/listings" },
    input: { schema: { queryParams: zHarborListListingsQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
