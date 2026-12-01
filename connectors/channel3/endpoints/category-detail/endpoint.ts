import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zPathId } from "../../schema/common.ts";

/** GET /v1/categories/{slug} — one category with its attributes. */
export default defineEndpoint({
    meta: {
        displayName: "Get Product Category",
        summary: "Get one category by slug, with its path, children and " +
            "filterable attributes.",
        description: "One product category by slug. Returns its title, " +
            "description, hierarchy path, child categories and the " +
            "structured attributes its products carry, with each numeric " +
            "attribute's units. Free. Suited to drilling into a category and " +
            "finding the attribute handles that channel3#v1/search filters " +
            "on.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/category-detail",
        notes: [
            "Free. `slug` goes in pathParams; an unknown slug answers 404.",
            "`attributes[].slug` is a handle for a product search's " +
            "`filters.attributes`, with `attributes[].values` as its values; " +
            "an attribute of type 'numeric' is a handle for " +
            "`filters.numeric_attributes`, in one of its `units`.",
        ],
    },
    request: { method: "GET", path: "/v1/categories/{slug}" },
    input: {
        schema: {
            pathParams: z.object({
                slug: zPathId.describe(
                    "Category slug (`categories[].slug`, or a product's " +
                        "`category.slug`).",
                ),
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
