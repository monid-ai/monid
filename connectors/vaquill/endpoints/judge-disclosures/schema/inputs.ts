import { z } from "zod";
import { zLimit, zOffset } from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    limit: zLimit.optional().describe("Rows per page, up to 100."),
    offset: zOffset.optional().describe("Rows to skip, up to 10000."),
});
