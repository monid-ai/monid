import { defineEndpoint } from "@shared/core";
import { zCountry } from "../../schema/common.ts";
import { zCategoriesValidateQueryParams } from "./schema/inputs.ts";

/**
 * `GET /api/v1/categories/validate` — resolve a term to its canonical Google
 * Maps category. FREE (inherits the provider model).
 */
export default defineEndpoint({
    meta: {
        displayName: "Validate Business Category",
        summary: "Check a term against Google Maps categories and get the " +
            "exact spelling to scrape.",
        description: "Resolve a business-type term to the canonical Google " +
            "Maps category mapsdataai#jobs accepts. Returns `{valid, " +
            "canonical, suggestions}`: when `valid` is true, submit " +
            "`canonical` verbatim (casing matters); when false, pick from " +
            "`suggestions`. Give `country` to also get `rare_in_country` " +
            "and `local_alternatives`. An unrecognised category is the most " +
            "common reason a scrape is rejected, so call this before " +
            "mapsdataai#jobs whenever the category came from free text. Free.",
        categories: ["maps"],
    },
    request: { method: "GET", path: "/categories/validate" },
    input: {
        schema: {
            queryParams: zCategoriesValidateQueryParams.extend({
                country: zCountry.describe(
                    "One of us, ca, uk, au, eu. Also reports whether Google " +
                        "rarely uses the category in this country, with " +
                        "local alternatives.",
                ).optional(),
            }),
        },
    },
});
