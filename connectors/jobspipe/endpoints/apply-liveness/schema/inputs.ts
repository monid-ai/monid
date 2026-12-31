import { z } from "zod";
import { zPostingUrl } from "../../../schema/common.ts";

/** JobsPipe `GET /v1/apply/liveness` query (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipeLivenessQuery = z.strictObject({
    url: zPostingUrl,
    via: z.enum(["api", "page"]).optional().describe(
        "How to ask a Greenhouse board: its job data (the default) or its " +
            "job page.",
    ),
});
