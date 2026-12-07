import { z } from "zod";
import { zOpinionId } from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    opinionIds: z.array(zOpinionId).min(1).max(20).describe("Opinion ids."),
    format: z.enum(["html", "text"]).optional().describe("`html` by default."),
});
