import { z } from "zod";
import { handle } from "../../../schema/inputs.ts";
export const query = z.strictObject({
    handle: handle,
    page: z.number().int().min(1).max(7).optional().describe(
        "LinkedIn results page, starting at 1.",
    ),
});
