import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_notification",
    "Fetch a single notification subscription.",
    false,
    z.strictObject({
        notificationId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/),
    }),
);
