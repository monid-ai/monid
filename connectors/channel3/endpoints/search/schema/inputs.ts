import { z } from "zod";
import {
    IMAGE_URL_DESCRIPTION,
    zImageUrlValue,
    zPageTokenValue,
    zProductPageLimit,
    zSearchConfig,
    zSearchFilters,
} from "../../../schema/common.ts";

/**
 * `POST /v1/search` body: the vendor's SearchRequest. `base64_image` is not
 * mirrored: an image is accepted by public URL only, so a run record never
 * holds image bytes. The three search inputs are nullable upstream; the
 * binding requires at least one of them non-null.
 */

export const QUERY_DESCRIPTION = "Text search query.";
export const PAGE_TOKEN_DESCRIPTION =
    "`next_page_token` from a previous search page, to fetch the next page. " +
    "It carries the original query, so it can be sent alone.";

export const zSearchQueryValue = z.string().min(1);

export const zSearchBody = z.object({
    query: zSearchQueryValue.nullable().describe(QUERY_DESCRIPTION).optional(),
    image_url: zImageUrlValue.nullable().describe(IMAGE_URL_DESCRIPTION)
        .optional(),
    limit: zProductPageLimit,
    filters: zSearchFilters.describe(
        "Search only products that match every filter.",
    ).optional(),
    config: zSearchConfig.describe("Search mode, locale and units.")
        .optional(),
    page_token: zPageTokenValue.nullable().describe(PAGE_TOKEN_DESCRIPTION)
        .optional(),
}).strict();
