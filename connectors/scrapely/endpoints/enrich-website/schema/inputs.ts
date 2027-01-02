import { z } from "zod";
import { zHandle } from "../../../schema/common.ts";

/** `POST /enrich/website` request body — the OpenAPI
 *  `DataWebsiteBatchRequest`. */
export const zEnrichWebsiteBody = z.object({
    handles: z.array(zHandle).min(1).max(10).describe(
        "X handles to look up, 1-10 per request (duplicates are removed).",
    ),
});
