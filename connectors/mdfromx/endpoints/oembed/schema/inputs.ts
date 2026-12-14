import { z } from "zod";
import { zHandle } from "../../../schema/inputs.ts";

export const zOembedQuery = z.strictObject({
    url: z.url().optional(),
    text: z.string().max(255).optional(),
    author: zHandle.optional(),
    status: z.string().regex(/^[0-9]{1,25}$/).optional(),
    provider: z.string().optional(),
});
