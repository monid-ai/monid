import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "update_profile",
    "Update a profile's name, externalId, or metadata.",
    true,
    z.strictObject({
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/),
        name: z.string().optional(),
        externalId: z.string().optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
    }),
);
