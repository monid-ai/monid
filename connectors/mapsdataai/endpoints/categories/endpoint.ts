import { defineEndpoint } from "@shared/core";
import { zCountry } from "../../schema/common.ts";
import { zCategoriesQueryParams } from "./schema/inputs.ts";

/**
 * `GET /api/v1/categories` — search the Google Maps category taxonomy that
 * mapsdataai#jobs accepts. FREE (inherits the provider model).
 *
 * `q` is required at the binding: the vendor answers an empty `q` with an
 * empty list, so a call without it can only ever return nothing.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Business Categories",
        summary: "Search the Google Maps categories a MapsData scrape " +
            "accepts.",
        description: "Search Google Maps business categories by substring " +
            "and get the exact names mapsdataai#jobs accepts as `query`, " +
            "e.g. 'roof' returns 'Roofing contractor'. Use it to browse " +
            "when you do not know the category's name; to check one term " +
            "you already have, mapsdataai#categories/validate returns the " +
            "canonical spelling directly. Give `country` to rank the " +
            "categories Google uses there first, each with a " +
            "`rare_in_country` flag. Free.",
        categories: ["maps"],
    },
    request: { method: "GET", path: "/categories" },
    input: {
        schema: {
            queryParams: zCategoriesQueryParams.extend({
                q: zCategoriesQueryParams.shape.q.unwrap().min(1),
                country: zCountry.describe(
                    "One of us, ca, uk, au, eu. Ranks categories Google uses in " +
                        "this country first and flags rare ones " +
                        "(`rare_in_country`).",
                ).optional(),
            }),
        },
    },
});
