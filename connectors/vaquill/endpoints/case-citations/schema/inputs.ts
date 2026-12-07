import { z } from "zod";
import { zLimit, zOffset } from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    direction: z.enum(["cites", "cited_by"]).optional().describe(
        "`cited_by` (default) lists later authority; `cites` lists what this one relies on.",
    ),
    category: z.enum(["negative", "caution", "neutral"]).optional().describe(
        "Keep one treatment category.",
    ),
    treatment: z.enum([
        "overruled",
        "abrogated",
        "reversed",
        "vacated",
        "superseded",
        "disapproved",
        "distinguished",
        "criticized",
        "questioned",
        "limited",
        "declined_to_follow",
        "followed",
        "cited",
        "explained",
        "relied_on",
    ]).optional().describe("Keep one treatment label."),
    limit: zLimit.optional().describe("Rows per page, up to 100."),
    offset: zOffset.optional().describe("Rows to skip, up to 10000."),
});
