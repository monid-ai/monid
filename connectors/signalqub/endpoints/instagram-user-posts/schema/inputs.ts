import { z } from "zod";
import { cursor, handle } from "../../../schema/inputs.ts";
export const query = z.strictObject({
    handle: handle,
    cursor: cursor,
    trim: z.boolean().optional().describe("Omit large metadata fields."),
});
