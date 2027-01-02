import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHarborListingPathParams } from "./schema/inputs.ts";

/** `GET /public/listings/{idOrSlug}` — one active public listing. */
export default defineEndpoint({
    meta: {
        displayName: "Get Harbor Listing",
        summary: "Get one active Harbor listing by id or URL slug.",
        description: "Fetch a single active public Harbor listing by UUID or " +
            "slug (today slugs match the listing id). Returns the list fields " +
            "plus full `description`, optional `deliveryDays`, cover and " +
            "gallery image URLs, seller headline, `sellerProfileUrl`, and " +
            "physical-goods fields such as `shippingCostCents`, " +
            "`stockQuantity`, and `soldOut` when present. Free and " +
            "unauthenticated. A missing or non-public listing answers 404.",
        docsUrl: "https://harbormarket.ai/api/v1/public/openapi.json",
        categories: ["marketplace", "jobs"],
    },
    request: { method: "GET", path: "/public/listings/{idOrSlug}" },
    input: { schema: { pathParams: zHarborListingPathParams } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
