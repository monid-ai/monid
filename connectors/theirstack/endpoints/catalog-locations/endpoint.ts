import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

/**
 * `GET /v0/catalog/locations` query — the mirror of TheirStack's
 * published parameters (design D25). `limit`'s vendor default (5) is
 * applied at the binding.
 */
const zCatalogLocationsQuery = z.strictObject({
    name: z.string().describe(
        "Search value for the location, this will be used to filter the " +
            "locations by name",
    ).optional(),
    id: z.array(z.number().int()).describe("The ids of the locations")
        .optional(),
    country_code: z.string().describe(
        "The country code of the location, all the returned locations " +
            "will be filtered by this country code",
    ).optional(),
    feature_code: z.array(z.string()).describe(
        "GeoNames feature code(s) to filter by location type (e.g. " +
            "PPL=populated place, ADM1=first-order admin division). See " +
            "https://www.geonames.org/export/codes.html",
    ).optional(),
    offset: z.number().int().min(0).describe("The offset of the results")
        .optional(),
    limit: z.number().int().min(1).max(100000).describe(
        "The limit of the results (default 5)",
    ).optional(),
});

/**
 * `GET /v0/catalog/locations` — cities and regions by name, with the id
 * the job search's `job_location_or` filter takes. FREE: it consumes no
 * credits.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Location Ids",
        summary:
            "Look up the id of a city or region to filter job searches by location. Free.",
        description: "Search cities and regions by name and get the id " +
            "the job search's `job_location_or` and `job_location_not` " +
            'filters take: send `name` ("Austin") and, to disambiguate, ' +
            "`country_code`. Locations with more job postings in the last " +
            "year come first, so the first result is usually the one to " +
            "use. Each location carries its id, name, region, country and " +
            "GeoNames feature code. For a whole country, filter jobs by " +
            "`job_country_code_or` instead. Free.",
        docsUrl:
            "https://theirstack.com/en/docs/api-reference/catalog/get_catalog_locations_v0",
        categories: ["jobs"],
    },
    request: { method: "GET", path: "/v0/catalog/locations" },
    input: {
        schema: {
            queryParams: zCatalogLocationsQuery.extend({
                limit: zCatalogLocationsQuery.shape.limit.unwrap().default(5),
            }),
        },
    },
    timeouts: { requestMs: 30_000, runMs: 35_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
