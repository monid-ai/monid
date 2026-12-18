import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_profile",
    "Fetch a single profile by ID.",
    false,
    z.strictObject({
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/),
    }),
);
