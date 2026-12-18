import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "delete_app",
    "Delete a BYOK OAuth app. Blocked (409) if any active integrations are still connected under it \u2014 disconnect or reconnect them first.",
    true,
    z.strictObject({ appId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/) }),
);
