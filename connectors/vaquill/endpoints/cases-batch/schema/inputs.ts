import { z } from "zod";
import { zCaseId } from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    caseIds: z.array(zCaseId).min(1).max(50).describe("Case ids."),
});
