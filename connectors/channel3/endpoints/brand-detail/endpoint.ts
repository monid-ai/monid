import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zPathId } from "../../schema/common.ts";

/** GET /v1/brands/{brand_id} — one brand. The vendor's `country` is not
 *  mirrored: it only scopes the commission rate the provider strips. */
export default defineEndpoint({
    meta: {
        displayName: "Get Brand",
        summary: "Get one brand by its id: name, logo and description.",
        description:
            "One brand by its Channel3 brand id. Returns the brand's " +
            "id, name, logo URL and description. Free. Suited to showing " +
            "brand context next to products; channel3#v1/browse lists the " +
            "brand's products.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/brand-detail",
        notes: [
            "Free. `brand_id` goes in pathParams; an unknown id answers 404.",
        ],
    },
    request: { method: "GET", path: "/v1/brands/{brand_id}" },
    input: {
        schema: {
            pathParams: z.object({
                brand_id: zPathId.describe(
                    "Channel3 brand id (`brands[].id` from brand search, or " +
                        "from a product's `brands`).",
                ),
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
