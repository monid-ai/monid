import { defineEndpoint } from "@shared/core";
import { zCountry } from "../../schema/common.ts";
import { zRegionsQueryParams } from "./schema/inputs.ts";

/**
 * `GET /api/v1/regions` — the exact region names mapsdataai#jobs accepts in
 * `states`. FREE (inherits the provider model).
 */
export default defineEndpoint({
    meta: {
        displayName: "List Scrape Regions",
        summary: "List the region names a MapsData scrape accepts for a " +
            "country.",
        description: "List the exact region names mapsdataai#jobs accepts in " +
            "`states` for one country: US states, Canadian provinces and " +
            "territories, UK nations and regions, Australian states and " +
            "territories, or, for `eu`, the countries themselves (the EU " +
            "members plus Norway, Switzerland, Iceland and " +
            "Liechtenstein). Submit them verbatim; abbreviations such as 'TX' " +
            "are rejected rather than expanded. Free.",
        categories: ["maps"],
    },
    request: { method: "GET", path: "/regions" },
    input: {
        schema: {
            queryParams: zRegionsQueryParams.extend({
                country: zCountry.describe(
                    "One of us, ca, uk, au, eu. The vendor defaults to us.",
                ).optional(),
            }),
        },
    },
});
