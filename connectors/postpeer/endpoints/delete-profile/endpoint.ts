import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "delete_profile",
    "Delete a profile. This does NOT delete the underlying integrations \u2014 they stay connected and can be reassigned to another profile.",
    true,
    z.strictObject({
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/),
    }),
);
