import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_app",
    "Fetch a single BYOK OAuth app by id.",
    false,
    z.strictObject({ appId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/) }),
);
