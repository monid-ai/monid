import { discoveryFilters } from "../../../schema/discovery.ts";

/** GET /v1/discover/count takes the shared filter set and nothing else. */
export const zCountQueryParams = discoveryFilters;
