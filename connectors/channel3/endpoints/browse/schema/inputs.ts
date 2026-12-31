import { z } from "zod";
import {
    zBaseConfig,
    zPageTokenValue,
    zProductPageLimit,
    zSearchFilters,
} from "../../../schema/common.ts";

/**
 * `POST /v1/browse` body: the vendor's BrowseRequest. The vendor needs at
 * least one of `filters.brand_ids`, `category_ids` or `website_ids` (its
 * other option, `config.collection_id`, is not mirrored); the binding
 * requires one of them non-empty.
 */
export const zBrowseBody = z.object({
    filters: zSearchFilters.describe(
        "The brands, retailers or categories to browse, plus any other " +
            "product filter.",
    ).optional(),
    limit: zProductPageLimit,
    page_token: zPageTokenValue.nullable().describe(
        "`next_page_token` from a previous browse page, to fetch the next " +
            "page. A browse stops after 5 pages.",
    ).optional(),
    config: zBaseConfig.describe("Locale and units.").optional(),
}).strict();
