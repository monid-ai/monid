import { z } from "zod";
import { zSiteId } from "../../../schema/common.ts";

export const zAnswersBody = z.strictObject({
    siteId: zSiteId,
    since: z.iso.datetime().optional().describe(
        "Only answers from this time on, for example 2026-12-30T08:00:00Z.",
    ),
    cursor: z.string().optional().describe(
        "nextCursor from the last call, for the next 50.",
    ),
});
