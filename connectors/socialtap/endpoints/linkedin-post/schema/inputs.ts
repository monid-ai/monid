import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/linkedin/post` query parameters. */
export const zLinkedinPostQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A LinkedIn post or article: " +
            "linkedin.com/posts/<author>_<slug>-activity-<id>-<code>, a feed " +
            "or embed link (feed/update/urn:li:activity:<id>, or " +
            "urn:li:share:, urn:li:ugcPost:), linkedin.com/pulse/<slug>, on " +
            "any country host, or urn:li:activity:<id> or its activity ID.",
    ),
    ...zCommonShape,
}).strict();
