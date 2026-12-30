import { z } from "zod";
import {
    IMAGE_URL_DESCRIPTION,
    zBaseConfig,
    zImageUrlValue,
    zPageTokenValue,
    zProductPageLimit,
    zSearchFilters,
} from "../../../schema/common.ts";

/**
 * `POST /v1/image-search` body: the vendor's ImageSearchRequest. The vendor
 * takes exactly one of `image_url` or `base64_image`; `base64_image` is not
 * mirrored (an image is accepted by public URL only), and the binding
 * requires `image_url`.
 */
export const zImageSearchBody = z.object({
    image_url: zImageUrlValue.nullable().describe(IMAGE_URL_DESCRIPTION)
        .optional(),
    limit: zProductPageLimit,
    filters: zSearchFilters.describe(
        "Search only products that match every filter.",
    ).optional(),
    config: zBaseConfig.describe("Locale and units.").optional(),
    page_token: zPageTokenValue.nullable().describe(
        "`next_page_token` from a previous image search page, to fetch the " +
            "next page. Send it with the same `image_url`.",
    ).optional(),
    segment: z.string().min(1).nullable().describe(
        'Image segmentation. Omit to search the whole image; "AUTO" crops the ' +
            'main product; an object name (e.g. "shoe", "mug") crops that ' +
            "object.",
    ).optional(),
}).strict();
