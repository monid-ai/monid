import { z } from "zod";
import { discoveryFilters } from "../../../schema/discovery.ts";

/** GET /v1/discover: the shared filter set plus paging. The price is per
 *  non-empty page, not per row, so `limit` stays optional. */
export const zDiscoverQueryParams = discoveryFilters.extend({
    limit: z.number().int().min(1).max(100).describe(
        "Rows per page, 1-100. Default 50.",
    ).optional(),
    offset: z.number().int().min(0).describe(
        "Rows to skip. Default 0.",
    ).optional(),
}).strict();
